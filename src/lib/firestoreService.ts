import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AppUser,
  BroadcastNotification,
  EarningTask,
  PlatformSettings,
  ReferralRecord,
  WithdrawalRequest,
} from '../types/admin';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_REFERRALS,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
  INITIAL_USERS,
  INITIAL_WITHDRAWALS,
} from '../data/seedData';

function toIso(val: unknown, fallback: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return fallback;
}

export async function seedFirestoreIfEmpty(adminUid: string, adminEmail: string): Promise<void> {
  const settingsRef = doc(db, 'settings', 'global');
  try {
    const snap = await getDoc(settingsRef);
    if (snap.exists()) {
      return;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/global');
  }

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'admins', adminUid), {
      uid: adminUid,
      email: adminEmail,
      displayName: 'Patron Kinshasa',
      role: 'owner',
      createdAt: serverTimestamp(),
    });

    batch.set(settingsRef, {
      signupBonusUsd: INITIAL_SETTINGS.signupBonusUsd,
      firstTaskBonusUsd: INITIAL_SETTINGS.firstTaskBonusUsd,
      minWithdrawalUsd: INITIAL_SETTINGS.minWithdrawalUsd,
      usdToFcRate: INITIAL_SETTINGS.usdToFcRate,
      maxAccountsPerDevice: INITIAL_SETTINGS.maxAccountsPerDevice,
      updatedBy: adminEmail,
      updatedAt: serverTimestamp(),
    });

    for (const u of INITIAL_USERS) {
      batch.set(doc(db, 'app_users', u.id), {
        ...u,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const r of INITIAL_REFERRALS) {
      batch.set(doc(db, 'referrals', r.id), {
        ...r,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const w of INITIAL_WITHDRAWALS) {
      batch.set(doc(db, 'withdrawals', w.id), {
        ...w,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const t of INITIAL_TASKS) {
      batch.set(doc(db, 'tasks', t.id), {
        ...t,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const n of INITIAL_NOTIFICATIONS) {
      batch.set(doc(db, 'notifications', n.id), {
        ...n,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
  }
}

export function subscribeAdminCollections(handlers: {
  onUsers: (users: AppUser[]) => void;
  onReferrals: (referrals: ReferralRecord[]) => void;
  onWithdrawals: (withdrawals: WithdrawalRequest[]) => void;
  onTasks: (tasks: EarningTask[]) => void;
  onNotifications: (notifications: BroadcastNotification[]) => void;
  onSettings: (settings: PlatformSettings) => void;
  onError: (err: Error) => void;
}): () => void {
  const nowFallback = new Date().toISOString();

  const unsubUsers = onSnapshot(
    query(collection(db, 'app_users'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: AppUser[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<AppUser, 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: toIso(data.createdAt, nowFallback),
          updatedAt: toIso(data.updatedAt, nowFallback),
        };
      });
      handlers.onUsers(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'app_users');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  const unsubReferrals = onSnapshot(
    query(collection(db, 'referrals'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: ReferralRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<ReferralRecord, 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: toIso(data.createdAt, nowFallback),
          updatedAt: toIso(data.updatedAt, nowFallback),
        };
      });
      handlers.onReferrals(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'referrals');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  const unsubWithdrawals = onSnapshot(
    query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: WithdrawalRequest[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<WithdrawalRequest, 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: toIso(data.createdAt, nowFallback),
          updatedAt: toIso(data.updatedAt, nowFallback),
        };
      });
      handlers.onWithdrawals(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'withdrawals');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  const unsubTasks = onSnapshot(
    query(collection(db, 'tasks'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: EarningTask[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<EarningTask, 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: toIso(data.createdAt, nowFallback),
          updatedAt: toIso(data.updatedAt, nowFallback),
        };
      });
      handlers.onTasks(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'tasks');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  const unsubNotifs = onSnapshot(
    query(collection(db, 'notifications'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: BroadcastNotification[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<BroadcastNotification, 'createdAt'>),
          id: d.id,
          createdAt: toIso(data.createdAt, nowFallback),
        };
      });
      handlers.onNotifications(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  const unsubSettings = onSnapshot(
    doc(db, 'settings', 'global'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        handlers.onSettings({
          ...(data as Omit<PlatformSettings, 'updatedAt'>),
          updatedAt: toIso(data.updatedAt, nowFallback),
        });
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, 'settings/global');
      } catch (wrapped) {
        handlers.onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubUsers();
    unsubReferrals();
    unsubWithdrawals();
    unsubTasks();
    unsubNotifs();
    unsubSettings();
  };
}

export async function firestoreApproveWithdrawal(withdrawalId: string, adminId: string): Promise<void> {
  const path = `withdrawals/${withdrawalId}`;
  try {
    await updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status: 'approved',
      processedBy: adminId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function firestoreRejectWithdrawal(
  withdrawalId: string,
  userId: string,
  newBalanceUsd: number,
  reason: string,
  adminId: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'withdrawals', withdrawalId), {
      status: 'rejected',
      rejectionReason: reason,
      processedBy: adminId,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'app_users', userId), {
      balanceUsd: newBalanceUsd,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawalId}`);
  }
}

export async function firestoreSetUserBlock(
  userId: string,
  shouldBlock: boolean,
  reason: string,
  riskScore: number
): Promise<void> {
  const path = `app_users/${userId}`;
  try {
    await updateDoc(doc(db, 'app_users', userId), {
      status: shouldBlock ? 'blocked' : 'active',
      blockReason: shouldBlock ? reason : '',
      riskScore,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function firestoreCreateTask(task: EarningTask): Promise<void> {
  const path = `tasks/${task.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: task.id,
      title: task.title,
      category: task.category,
      rewardUsd: task.rewardUsd,
      description: task.description,
      dailyLimit: task.dailyLimit,
      completionsCount: task.completionsCount,
      active: task.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (task.actionUrl) {
      payload.actionUrl = task.actionUrl;
    }
    await setDoc(doc(db, 'tasks', task.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function firestoreToggleTask(taskId: string, active: boolean): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function firestoreDeleteTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function firestoreCreateNotification(notif: BroadcastNotification): Promise<void> {
  const path = `notifications/${notif.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: notif.id,
      title: notif.title,
      messageFr: notif.messageFr,
      segment: notif.segment,
      recipientCount: notif.recipientCount,
      sentBy: notif.sentBy,
      createdAt: serverTimestamp(),
    };
    if (notif.messageLn) {
      payload.messageLn = notif.messageLn;
    }
    await setDoc(doc(db, 'notifications', notif.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function firestoreSaveSettings(settings: PlatformSettings): Promise<void> {
  const path = 'settings/global';
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      signupBonusUsd: settings.signupBonusUsd,
      firstTaskBonusUsd: settings.firstTaskBonusUsd,
      minWithdrawalUsd: settings.minWithdrawalUsd,
      usdToFcRate: settings.usdToFcRate,
      maxAccountsPerDevice: settings.maxAccountsPerDevice,
      updatedBy: settings.updatedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
