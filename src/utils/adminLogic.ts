import {
  AppUser,
  BroadcastNotification,
  DashboardMetrics,
  EarningTask,
  NotificationSegment,
  PeriodDataPoint,
  PlatformSettings,
  ReferralRecord,
  StatsPeriod,
  TaskCategory,
  WithdrawalRequest,
} from '../types/admin';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  phonePattern: /^\+[0-9]{8,18}$/,
  maxTitleLength: 120,
  minTitleLength: 3,
  maxDescriptionLength: 400,
  minDescriptionLength: 5,
  maxReasonLength: 300,
  maxNotifTitleLength: 100,
  maxNotifMessageLength: 400,
  maxRewardUsd: 100,
  maxDailyLimit: 1000000,
} as const;

export function roundUsd(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatUsd(amountUsd: number): string {
  return `${amountUsd.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} $`;
}

export function formatFc(amountUsd: number, usdToFcRate: number): string {
  const fc = Math.round(amountUsd * usdToFcRate);
  return `${fc.toLocaleString('fr-FR')} FC`;
}

export function isSameDay(isoDate: string, referenceDate: Date): boolean {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return (
    parsed.getUTCFullYear() === referenceDate.getUTCFullYear() &&
    parsed.getUTCMonth() === referenceDate.getUTCMonth() &&
    parsed.getUTCDate() === referenceDate.getUTCDate()
  );
}

export function computeDashboardMetrics(
  users: AppUser[],
  referrals: ReferralRecord[],
  withdrawals: WithdrawalRequest[],
  now: Date = new Date()
): DashboardMetrics {
  const blockedUserIds = new Set(
    users.filter((u) => u.status === 'blocked').map((u) => u.id)
  );

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending');
  const approvedWithdrawals = withdrawals.filter((w) => w.status === 'approved');

  const pendingWithdrawalsUsd = pendingWithdrawals.reduce(
    (sum, w) => sum + w.amountUsd,
    0
  );
  const activeBalancesUsd = users
    .filter((u) => u.status !== 'blocked')
    .reduce((sum, u) => sum + u.balanceUsd, 0);

  const totalPaidUsd = approvedWithdrawals.reduce(
    (sum, w) => sum + w.amountUsd,
    0
  );

  const referralsToday = referrals.filter((r) => isSameDay(r.createdAt, now)).length;

  return {
    totalUsers: users.length,
    referralsToday,
    totalToPayUsd: roundUsd(pendingWithdrawalsUsd + activeBalancesUsd),
    totalPaidUsd: roundUsd(totalPaidUsd),
    blockedCheaters: blockedUserIds.size,
    pendingWithdrawalsCount: pendingWithdrawals.length,
  };
}

export function approveWithdrawalInState(
  withdrawals: WithdrawalRequest[],
  withdrawalId: string,
  adminId: string,
  nowIso: string
): { withdrawals: WithdrawalRequest[]; updated: WithdrawalRequest | null } {
  let updated: WithdrawalRequest | null = null;
  const next = withdrawals.map((w) => {
    if (w.id !== withdrawalId || w.status !== 'pending') {
      return w;
    }
    updated = {
      ...w,
      status: 'approved',
      processedBy: adminId,
      rejectionReason: undefined,
      updatedAt: nowIso,
    };
    return updated;
  });
  return { withdrawals: next, updated };
}

export function rejectWithdrawalInState(
  withdrawals: WithdrawalRequest[],
  users: AppUser[],
  withdrawalId: string,
  reason: string,
  adminId: string,
  nowIso: string
): {
  withdrawals: WithdrawalRequest[];
  users: AppUser[];
  updatedWithdrawal: WithdrawalRequest | null;
  refundedUser: AppUser | null;
} {
  const cleanReason = reason.trim().slice(0, BLUEPRINT_LIMITS.maxReasonLength);
  if (cleanReason.length < 3) {
    throw new Error('Le motif du refus doit contenir au moins 3 caractères.');
  }

  let updatedWithdrawal: WithdrawalRequest | null = null;
  let targetUserId: string | null = null;
  let refundAmount = 0;

  const nextWithdrawals = withdrawals.map((w) => {
    if (w.id !== withdrawalId || w.status !== 'pending') {
      return w;
    }
    targetUserId = w.userId;
    refundAmount = w.amountUsd;
    updatedWithdrawal = {
      ...w,
      status: 'rejected',
      rejectionReason: cleanReason,
      processedBy: adminId,
      updatedAt: nowIso,
    };
    return updatedWithdrawal;
  });

  if (!updatedWithdrawal || !targetUserId) {
    return {
      withdrawals,
      users,
      updatedWithdrawal: null,
      refundedUser: null,
    };
  }

  let refundedUser: AppUser | null = null;
  const nextUsers = users.map((u) => {
    if (u.id !== targetUserId) {
      return u;
    }
    refundedUser = {
      ...u,
      balanceUsd: roundUsd(u.balanceUsd + refundAmount),
      updatedAt: nowIso,
    };
    return refundedUser;
  });

  return {
    withdrawals: nextWithdrawals,
    users: nextUsers,
    updatedWithdrawal,
    refundedUser,
  };
}

export function setUserBlockStatusInState(
  users: AppUser[],
  referrals: ReferralRecord[],
  userId: string,
  shouldBlock: boolean,
  reason: string,
  nowIso: string
): {
  users: AppUser[];
  referrals: ReferralRecord[];
  updatedUser: AppUser | null;
} {
  const cleanReason = reason.trim().slice(0, BLUEPRINT_LIMITS.maxReasonLength);
  if (shouldBlock && cleanReason.length < 3) {
    throw new Error('Veuillez indiquer un motif de blocage (min. 3 caractères).');
  }

  let updatedUser: AppUser | null = null;
  const nextUsers = users.map((u) => {
    if (u.id !== userId) {
      return u;
    }
    updatedUser = {
      ...u,
      status: shouldBlock ? 'blocked' : 'active',
      blockReason: shouldBlock ? cleanReason : undefined,
      riskScore: shouldBlock ? Math.max(u.riskScore, 85) : Math.min(u.riskScore, 20),
      updatedAt: nowIso,
    };
    return updatedUser;
  });

  const nextReferrals = referrals.map((r) => {
    if (r.referrerId !== userId && r.referredUserId !== userId) {
      return r;
    }
    return {
      ...r,
      fraudFlag: shouldBlock ? ('blocked' as const) : ('none' as const),
      updatedAt: nowIso,
    };
  });

  return { users: nextUsers, referrals: nextReferrals, updatedUser };
}

export function validateAndBuildTask(
  input: {
    id: string;
    title: string;
    category: TaskCategory;
    rewardUsd: number;
    description: string;
    actionUrl?: string;
    dailyLimit: number;
  },
  nowIso: string
): EarningTask {
  const title = input.title.trim();
  const description = input.description.trim();
  const actionUrl = input.actionUrl?.trim();

  if (!BLUEPRINT_LIMITS.idPattern.test(input.id)) {
    throw new Error('Identifiant de tâche invalide.');
  }
  if (
    title.length < BLUEPRINT_LIMITS.minTitleLength ||
    title.length > BLUEPRINT_LIMITS.maxTitleLength
  ) {
    throw new Error('Le titre doit contenir entre 3 et 120 caractères.');
  }
  if (
    description.length < BLUEPRINT_LIMITS.minDescriptionLength ||
    description.length > BLUEPRINT_LIMITS.maxDescriptionLength
  ) {
    throw new Error('La description doit contenir entre 5 et 400 caractères.');
  }
  if (
    !Number.isFinite(input.rewardUsd) ||
    input.rewardUsd <= 0 ||
    input.rewardUsd > BLUEPRINT_LIMITS.maxRewardUsd
  ) {
    throw new Error('La récompense doit être comprise entre 0.01 $ et 100 $.');
  }
  if (
    !Number.isFinite(input.dailyLimit) ||
    input.dailyLimit < 1 ||
    input.dailyLimit > BLUEPRINT_LIMITS.maxDailyLimit
  ) {
    throw new Error('La limite quotidienne doit être au moins 1.');
  }

  return {
    id: input.id,
    title,
    category: input.category,
    rewardUsd: roundUsd(input.rewardUsd),
    description,
    actionUrl: actionUrl ? actionUrl.slice(0, 300) : undefined,
    dailyLimit: Math.round(input.dailyLimit),
    completionsCount: 0,
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function countRecipientsForSegment(
  users: AppUser[],
  segment: NotificationSegment,
  minWithdrawalUsd: number
): number {
  if (segment === 'all') {
    return users.filter((u) => u.status !== 'blocked').length;
  }
  if (segment === 'active') {
    return users.filter((u) => u.status === 'active').length;
  }
  return users.filter(
    (u) => u.status === 'active' && u.balanceUsd >= minWithdrawalUsd
  ).length;
}

export function validateAndBuildNotification(
  input: {
    id: string;
    title: string;
    messageFr: string;
    messageLn?: string;
    segment: NotificationSegment;
    sentBy: string;
  },
  users: AppUser[],
  minWithdrawalUsd: number,
  nowIso: string
): BroadcastNotification {
  const title = input.title.trim();
  const messageFr = input.messageFr.trim();
  const messageLn = input.messageLn?.trim();

  if (title.length < 2 || title.length > BLUEPRINT_LIMITS.maxNotifTitleLength) {
    throw new Error('Le titre de notification doit contenir entre 2 et 100 caractères.');
  }
  if (messageFr.length < 5 || messageFr.length > BLUEPRINT_LIMITS.maxNotifMessageLength) {
    throw new Error('Le message en français doit contenir entre 5 et 400 caractères.');
  }

  return {
    id: input.id,
    title,
    messageFr,
    messageLn: messageLn ? messageLn.slice(0, BLUEPRINT_LIMITS.maxNotifMessageLength) : undefined,
    segment: input.segment,
    recipientCount: countRecipientsForSegment(users, input.segment, minWithdrawalUsd),
    sentBy: input.sentBy,
    createdAt: nowIso,
  };
}

export function validatePlatformSettings(
  input: Omit<PlatformSettings, 'updatedAt'> & { updatedAt?: string },
  nowIso: string
): PlatformSettings {
  if (input.signupBonusUsd < 0 || input.signupBonusUsd > 100) {
    throw new Error("Le bonus d'inscription doit être compris entre 0 $ et 100 $.");
  }
  if (input.firstTaskBonusUsd < 0 || input.firstTaskBonusUsd > 500) {
    throw new Error('Le bonus première tâche doit être compris entre 0 $ et 500 $.');
  }
  if (input.minWithdrawalUsd < 1 || input.minWithdrawalUsd > 1000) {
    throw new Error('Le minimum de retrait doit être compris entre 1 $ et 1 000 $.');
  }
  if (input.usdToFcRate < 100 || input.usdToFcRate > 100000) {
    throw new Error('Le taux USD -> FC doit être compris entre 100 et 100 000 FC.');
  }
  if (input.maxAccountsPerDevice < 1 || input.maxAccountsPerDevice > 20) {
    throw new Error('La limite par appareil doit être entre 1 et 20 comptes.');
  }

  return {
    signupBonusUsd: roundUsd(input.signupBonusUsd),
    firstTaskBonusUsd: roundUsd(input.firstTaskBonusUsd),
    minWithdrawalUsd: roundUsd(input.minWithdrawalUsd),
    usdToFcRate: Math.round(input.usdToFcRate),
    maxAccountsPerDevice: Math.round(input.maxAccountsPerDevice),
    updatedBy: input.updatedBy,
    updatedAt: nowIso,
  };
}

export function computePeriodStats(
  users: AppUser[],
  referrals: ReferralRecord[],
  withdrawals: WithdrawalRequest[],
  period: StatsPeriod,
  referenceDate: Date = new Date()
): PeriodDataPoint[] {
  const approvedWithdrawals = withdrawals.filter((w) => w.status === 'approved');

  if (period === 'day') {
    const dayLabels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const buckets: PeriodDataPoint[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const target = new Date(referenceDate);
      target.setUTCDate(referenceDate.getUTCDate() - offset);
      const label =
        offset === 0
          ? "Aujourd'hui"
          : `${dayLabels[target.getUTCDay()]} ${target.getUTCDate()}`;

      const refs = referrals.filter((r) => isSameDay(r.createdAt, target)).length;
      const newUsers = users.filter((u) => isSameDay(u.createdAt, target)).length;
      const payouts = approvedWithdrawals
        .filter((w) => isSameDay(w.updatedAt, target))
        .reduce((sum, w) => sum + w.amountUsd, 0);

      buckets.push({
        label,
        referrals: refs,
        newUsers,
        payoutsUsd: roundUsd(payouts),
      });
    }
    return buckets;
  }

  if (period === 'week') {
    const buckets: PeriodDataPoint[] = [];
    for (let w = 3; w >= 0; w--) {
      const end = new Date(referenceDate);
      end.setUTCDate(referenceDate.getUTCDate() - w * 7);
      end.setUTCHours(23, 59, 59, 999);
      const start = new Date(end);
      start.setUTCDate(end.getUTCDate() - 6);
      start.setUTCHours(0, 0, 0, 0);

      const inRange = (iso: string) => {
        const d = new Date(iso).getTime();
        return d >= start.getTime() && d <= end.getTime();
      };

      buckets.push({
        label: w === 0 ? 'Cette sem.' : `Sem. -${w}`,
        referrals: referrals.filter((r) => inRange(r.createdAt)).length,
        newUsers: users.filter((u) => inRange(u.createdAt)).length,
        payoutsUsd: roundUsd(
          approvedWithdrawals
            .filter((wd) => inRange(wd.updatedAt))
            .reduce((sum, wd) => sum + wd.amountUsd, 0)
        ),
      });
    }
    return buckets;
  }

  const monthNames = [
    'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
    'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc',
  ];
  const buckets: PeriodDataPoint[] = [];
  for (let m = 5; m >= 0; m--) {
    const target = new Date(
      Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - m, 1)
    );
    const y = target.getUTCFullYear();
    const mo = target.getUTCMonth();

    const inMonth = (iso: string) => {
      const d = new Date(iso);
      return d.getUTCFullYear() === y && d.getUTCMonth() === mo;
    };

    buckets.push({
      label: `${monthNames[mo]}`,
      referrals: referrals.filter((r) => inMonth(r.createdAt)).length,
      newUsers: users.filter((u) => inMonth(u.createdAt)).length,
      payoutsUsd: roundUsd(
        approvedWithdrawals
          .filter((w) => inMonth(w.updatedAt))
          .reduce((sum, w) => sum + w.amountUsd, 0)
      ),
    });
  }
  return buckets;
}

export function getReferralTotalEarned(record: ReferralRecord): number {
  const s = record.signupPaid ? record.signupBonusUsd : 0;
  const t = record.taskBonusPaid ? record.taskBonusUsd : 0;
  return roundUsd(s + t);
}
