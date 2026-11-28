import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_REFERRALS,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
  INITIAL_USERS,
  INITIAL_WITHDRAWALS,
} from './data/seedData';
import { auth, googleProvider } from './lib/firebase';
import {
  firestoreApproveWithdrawal,
  firestoreCreateNotification,
  firestoreCreateTask,
  firestoreDeleteTask,
  firestoreRejectWithdrawal,
  firestoreSaveSettings,
  firestoreSetUserBlock,
  firestoreToggleTask,
  seedFirestoreIfEmpty,
  subscribeAdminCollections,
} from './lib/firestoreService';
import {
  AdminTab,
  AppUser,
  BroadcastNotification,
  EarningTask,
  NotificationSegment,
  PlatformSettings,
  ReferralRecord,
  TaskCategory,
  WithdrawalRequest,
} from './types/admin';
import {
  approveWithdrawalInState,
  computeDashboardMetrics,
  rejectWithdrawalInState,
  setUserBlockStatusInState,
  validateAndBuildNotification,
  validateAndBuildTask,
  validatePlatformSettings,
} from './utils/adminLogic';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardOverview } from './components/DashboardOverview';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { NotificationsPanel } from './components/NotificationsPanel';
import { ReferralsPanel } from './components/ReferralsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { SidebarNav } from './components/SidebarNav';
import { TasksPanel } from './components/TasksPanel';
import { UsersPanel } from './components/UsersPanel';
import { WithdrawalsPanel } from './components/WithdrawalsPanel';

const STORAGE_KEY = 'cashinvite_kinshasa_admin_v1';
const PASSWORD_KEY = 'cashinvite_kinshasa_admin_pwd';
const DEFAULT_ADMIN_PASSWORD = 'Kinshasa2026!';

interface PersistedState {
  users: AppUser[];
  referrals: ReferralRecord[];
  withdrawals: WithdrawalRequest[];
  tasks: EarningTask[];
  notifications: BroadcastNotification[];
  settings: PlatformSettings;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Fallback to deterministic seed
  }
  return {
    users: INITIAL_USERS,
    referrals: INITIAL_REFERRALS,
    withdrawals: INITIAL_WITHDRAWALS,
    tasks: INITIAL_TASKS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
  };
}

function AdminDashboardContent() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [adminPassword, setAdminPassword] = useState<string>(() => {
    try {
      return localStorage.getItem(PASSWORD_KEY) || DEFAULT_ADMIN_PASSWORD;
    } catch {
      return DEFAULT_ADMIN_PASSWORD;
    }
  });

  const [isUnlocked, setIsUnlocked] = useState<boolean>(initialAutostart);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const initialState = useMemo(() => loadInitialState(), []);
  const [users, setUsers] = useState<AppUser[]>(initialState.users);
  const [referrals, setReferrals] = useState<ReferralRecord[]>(initialState.referrals);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>(initialState.withdrawals);
  const [tasks, setTasks] = useState<EarningTask[]>(initialState.tasks);
  const [notifications, setNotifications] = useState<BroadcastNotification[]>(
    initialState.notifications
  );
  const [settings, setSettings] = useState<PlatformSettings>(initialState.settings);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string>('');
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [rejectTarget, setRejectTarget] = useState<WithdrawalRequest | null>(null);
  const [blockTarget, setBlockTarget] = useState<AppUser | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist local sandbox state whenever not using live Firebase auth
  useEffect(() => {
    if (firebaseUser) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ users, referrals, withdrawals, tasks, notifications, settings })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [firebaseUser, users, referrals, withdrawals, tasks, notifications, settings]);

  // Firebase Auth listener + real-time Firestore subscriptions
  useEffect(() => {
    const allowedAdminEmails = new Set(['focosmelo@gmail.com', 'remymoba28@gmail.com']);
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      const normalizedEmail = user?.email?.toLowerCase() ?? '';
      if (user && allowedAdminEmails.has(normalizedEmail)) {
        setFirebaseUser(user);
        setIsUnlocked(true);
        setAuthError('');
        try {
          await seedFirestoreIfEmpty(user.uid, normalizedEmail);
        } catch (err) {
          setAsyncError(err as Error);
        }
      } else if (user) {
        await signOut(auth);
        setFirebaseUser(null);
        setAuthError('Accès refusé : ce compte Google n’est pas administrateur.');
      } else {
        setFirebaseUser(null);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeAdminCollections({
      onUsers: setUsers,
      onReferrals: setReferrals,
      onWithdrawals: setWithdrawals,
      onTasks: setTasks,
      onNotifications: setNotifications,
      onSettings: setSettings,
      onError: (err) => setAsyncError(err),
    });
    return () => unsub();
  }, [firebaseUser]);

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `Connexion Google impossible : ${err.message}`
          : 'Connexion Google annulée.'
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsUnlocked(false);
  };

  const metrics = useMemo(
    () => computeDashboardMetrics(users, referrals, withdrawals),
    [users, referrals, withdrawals]
  );

  const flaggedCount = useMemo(
    () => users.filter((u) => u.status === 'flagged').length,
    [users]
  );

  // Actions
  const handleApproveWithdrawal = async (withdrawalId: string) => {
    const nowIso = new Date().toISOString();
    const adminId = firebaseUser?.email || 'Patron Kinshasa';
    const result = approveWithdrawalInState(withdrawals, withdrawalId, adminId, nowIso);
    if (!result.updated) return;

    if (firebaseUser) {
      await firestoreApproveWithdrawal(withdrawalId, adminId);
    } else {
      setWithdrawals(result.withdrawals);
    }
    showToast(`Retrait de ${result.updated.userName} validé.`);
  };

  const handleConfirmRejectWithdrawal = async (reason: string) => {
    if (!rejectTarget) return;
    const nowIso = new Date().toISOString();
    const adminId = firebaseUser?.email || 'Patron Kinshasa';
    const result = rejectWithdrawalInState(
      withdrawals,
      users,
      rejectTarget.id,
      reason,
      adminId,
      nowIso
    );
    if (!result.updatedWithdrawal || !result.refundedUser) return;

    if (firebaseUser) {
      await firestoreRejectWithdrawal(
        rejectTarget.id,
        rejectTarget.userId,
        result.refundedUser.balanceUsd,
        reason,
        adminId
      );
    } else {
      setWithdrawals(result.withdrawals);
      setUsers(result.users);
    }
    showToast(`Retrait de ${rejectTarget.userName} refusé et solde recrédité.`);
    setRejectTarget(null);
  };

  const handleConfirmBlockUser = async (reason: string) => {
    if (!blockTarget) return;
    const nowIso = new Date().toISOString();
    const result = setUserBlockStatusInState(
      users,
      referrals,
      blockTarget.id,
      true,
      reason,
      nowIso
    );
    if (!result.updatedUser) return;

    if (firebaseUser) {
      await firestoreSetUserBlock(
        blockTarget.id,
        true,
        reason,
        result.updatedUser.riskScore
      );
    } else {
      setUsers(result.users);
      setReferrals(result.referrals);
    }
    showToast(`Compte ${blockTarget.fullName} bloqué.`);
    setBlockTarget(null);
  };

  const handleUnblockUser = async (userId: string) => {
    const nowIso = new Date().toISOString();
    const result = setUserBlockStatusInState(users, referrals, userId, false, '', nowIso);
    if (!result.updatedUser) return;

    if (firebaseUser) {
      await firestoreSetUserBlock(userId, false, '', result.updatedUser.riskScore);
    } else {
      setUsers(result.users);
      setReferrals(result.referrals);
    }
    showToast(`Compte ${result.updatedUser.fullName} débloqué.`);
  };

  const handleCreateTask = async (input: {
    title: string;
    category: TaskCategory;
    rewardUsd: number;
    description: string;
    actionUrl?: string;
    dailyLimit: number;
  }) => {
    const nowIso = new Date().toISOString();
    const newTask = validateAndBuildTask(
      {
        id: `tsk_${Date.now()}`,
        ...input,
      },
      nowIso
    );

    if (firebaseUser) {
      await firestoreCreateTask(newTask);
    } else {
      setTasks((prev) => [newTask, ...prev]);
    }
    showToast(`Tâche « ${newTask.title} » publiée.`);
  };

  const handleToggleTask = async (taskId: string, active: boolean) => {
    if (firebaseUser) {
      await firestoreToggleTask(taskId, active);
    } else {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, active, updatedAt: new Date().toISOString() } : t
        )
      );
    }
    showToast(active ? 'Tâche activée.' : 'Tâche mise en pause.');
  };

  const handleDeleteTask = async (taskId: string) => {
    if (firebaseUser) {
      await firestoreDeleteTask(taskId);
    } else {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    }
    showToast('Tâche supprimée.');
  };

  const handleSendNotification = async (input: {
    title: string;
    messageFr: string;
    messageLn?: string;
    segment: NotificationSegment;
  }) => {
    const nowIso = new Date().toISOString();
    const notif = validateAndBuildNotification(
      {
        id: `ntf_${Date.now()}`,
        sentBy: firebaseUser?.email || 'Direction Kinshasa',
        ...input,
      },
      users,
      settings.minWithdrawalUsd,
      nowIso
    );

    if (firebaseUser) {
      await firestoreCreateNotification(notif);
    } else {
      setNotifications((prev) => [notif, ...prev]);
    }
    showToast(`Notification envoyée à ${notif.recipientCount} utilisateurs.`);
  };

  const handleSaveSettings = async (
    next: Omit<PlatformSettings, 'updatedAt' | 'updatedBy'>
  ) => {
    const nowIso = new Date().toISOString();
    const validated = validatePlatformSettings(
      {
        ...next,
        updatedBy: firebaseUser?.email || 'Direction Kinshasa',
      },
      nowIso
    );

    if (firebaseUser) {
      await firestoreSaveSettings(validated);
    } else {
      setSettings(validated);
    }
    showToast('Paramètres mis à jour.');
  };

  const handleChangeAdminPassword = (nextPwd: string) => {
    setAdminPassword(nextPwd);
    try {
      localStorage.setItem(PASSWORD_KEY, nextPwd);
    } catch {
      // ignore
    }
  };

  if (!isUnlocked) {
    return (
      <LoginView
        expectedPassword={adminPassword}
        authError={authError}
        isGoogleLoading={isGoogleLoading}
        onPasswordLogin={() => setIsUnlocked(true)}
        onGoogleLogin={handleGoogleLogin}
      />
    );
  }

  const pageTitle: Record<AdminTab, string> = {
    overview: 'Tableau de bord Patron',
    withdrawals: 'Validation des retraits',
    users: 'Utilisateurs & Anti-fraude',
    referrals: 'Suivi des parrainages (1 $ + 4 $)',
    tasks: 'Gestion des tâches',
    notifications: 'Notifications push',
    settings: 'Paramètres globaux',
  };

  const primaryHeaderAction = () => {
    if (activeTab === 'withdrawals') {
      return (
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#17201B] hover:bg-[#1E2A23] border border-white/15 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          Vérifier les comptes
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setActiveTab('withdrawals')}
        className="min-h-[40px] px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
      >
        Retraits ({metrics.pendingWithdrawalsCount})
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#090D0B] text-[#F4F7F5] flex flex-col lg:flex-row">
      <SidebarNav
        activeTab={activeTab}
        pendingWithdrawalsCount={metrics.pendingWithdrawalsCount}
        flaggedCount={flaggedCount}
        syncLabel={firebaseUser ? 'Firebase Firestore actif' : 'Mode Patron local'}
        onSelectTab={setActiveTab}
        onLogout={() => void handleLogout()}
      />

      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-8">
        {/* Clean 2-endpoint Dashboard Top Header */}
        <header className="sticky top-0 z-30 bg-[#090D0B]/95 backdrop-blur border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-white truncate">
              {pageTitle[activeTab]}
            </h1>
          </div>
          {primaryHeaderAction()}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto space-y-6">
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg bg-[#16A34A]/15 border border-[#22C55E]/40 px-4 py-3 text-sm text-[#86EFAC] flex items-center justify-between gap-3"
            >
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast('')}
                aria-label="Fermer la notification"
                className="text-xs text-[#86EFAC] hover:text-white px-2 py-1 rounded"
              >
                Fermer
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <DashboardOverview
              metrics={metrics}
              users={users}
              referrals={referrals}
              withdrawals={withdrawals}
              settings={settings}
              onNavigate={setActiveTab}
              onApproveWithdrawal={(id) => void handleApproveWithdrawal(id)}
              onRequestRejectWithdrawal={(wd) => setRejectTarget(wd)}
              onRequestBlockUser={(u) => setBlockTarget(u)}
            />
          )}

          {activeTab === 'withdrawals' && (
            <WithdrawalsPanel
              withdrawals={withdrawals}
              settings={settings}
              onApprove={(id) => void handleApproveWithdrawal(id)}
              onRequestReject={(wd) => setRejectTarget(wd)}
            />
          )}

          {activeTab === 'users' && (
            <UsersPanel
              users={users}
              settings={settings}
              onRequestBlock={(u) => setBlockTarget(u)}
              onUnblock={(id) => void handleUnblockUser(id)}
            />
          )}

          {activeTab === 'referrals' && (
            <ReferralsPanel
              referrals={referrals}
              users={users}
              onRequestBlockUser={(u) => setBlockTarget(u)}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksPanel
              tasks={tasks}
              settings={settings}
              onCreateTask={(input) => void handleCreateTask(input)}
              onToggleTask={(id, active) => void handleToggleTask(id, active)}
              onDeleteTask={(id) => void handleDeleteTask(id)}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsPanel
              notifications={notifications}
              users={users}
              settings={settings}
              onSendNotification={(input) => void handleSendNotification(input)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              settings={settings}
              adminPassword={adminPassword}
              isFirebaseConnected={Boolean(firebaseUser)}
              onSaveSettings={(next) => void handleSaveSettings(next)}
              onChangeAdminPassword={handleChangeAdminPassword}
              onConnectGoogleFirebase={handleGoogleLogin}
            />
          )}
        </main>
      </div>

      {/* Reject Withdrawal Modal */}
      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Refuser le retrait Mobile Money"
        description={
          rejectTarget
            ? `Refuser la demande de ${rejectTarget.userName} (${rejectTarget.provider} · ${rejectTarget.amountUsd} $) et recréditer son solde.`
            : ''
        }
        confirmLabel="Confirmer le refus"
        confirmTone="red"
        requireReason
        reasonLabel="Motif du refus (visible par l’utilisateur)"
        reasonPlaceholder="Ex. Numéro Mobile Money non enregistré au même nom..."
        onCancel={() => setRejectTarget(null)}
        onConfirm={(reason) => void handleConfirmRejectWithdrawal(reason)}
      />

      {/* Block User Modal */}
      <ConfirmModal
        open={Boolean(blockTarget)}
        title="Bloquer un utilisateur"
        description={
          blockTarget
            ? `Bloquer ${blockTarget.fullName} (${blockTarget.phone}) pour stopper ses retraits et parrainages.`
            : ''
        }
        confirmLabel="Bloquer le compte"
        confirmTone="red"
        requireReason
        reasonLabel="Motif du blocage anti-fraude"
        reasonPlaceholder="Ex. Multi-comptes détectés sur le même appareil..."
        defaultReason={
          blockTarget && blockTarget.riskScore >= 70
            ? 'Activité suspecte : multi-comptes sur le même appareil'
            : ''
        }
        onCancel={() => setBlockTarget(null)}
        onConfirm={(reason) => void handleConfirmBlockUser(reason)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminDashboardContent />
    </ErrorBoundary>
  );
}
