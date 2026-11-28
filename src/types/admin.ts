export type UserStatus = 'active' | 'flagged' | 'blocked';
export type FraudFlag = 'none' | 'same_device' | 'burst_signup' | 'blocked';
export type MobileMoneyProvider = 'Orange Money' | 'Airtel Money' | 'M-Pesa';
export type WithdrawalStatus = 'pending' | 'approved' | 'rejected';
export type TaskCategory = 'video' | 'survey' | 'app_test';
export type NotificationSegment = 'all' | 'active' | 'eligible_payout';
export type StatsPeriod = 'day' | 'week' | 'month';

export type AdminTab =
  | 'overview'
  | 'withdrawals'
  | 'users'
  | 'referrals'
  | 'tasks'
  | 'notifications'
  | 'settings';

export interface AppUser {
  id: string;
  fullName: string;
  phone: string;
  balanceUsd: number;
  totalEarnedUsd: number;
  referralCount: number;
  status: UserStatus;
  blockReason?: string;
  riskScore: number;
  deviceFingerprint: string;
  referredByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerName: string;
  referredUserId: string;
  referredUserName: string;
  referredPhone: string;
  signupBonusUsd: number;
  taskBonusUsd: number;
  signupPaid: boolean;
  firstTaskCompleted: boolean;
  taskBonusPaid: boolean;
  fraudFlag: FraudFlag;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  phone: string;
  provider: MobileMoneyProvider;
  amountUsd: number;
  status: WithdrawalStatus;
  rejectionReason?: string;
  processedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EarningTask {
  id: string;
  title: string;
  category: TaskCategory;
  rewardUsd: number;
  description: string;
  actionUrl?: string;
  dailyLimit: number;
  completionsCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  messageFr: string;
  messageLn?: string;
  segment: NotificationSegment;
  recipientCount: number;
  sentBy: string;
  createdAt: string;
}

export interface PlatformSettings {
  signupBonusUsd: number;
  firstTaskBonusUsd: number;
  minWithdrawalUsd: number;
  usdToFcRate: number;
  maxAccountsPerDevice: number;
  updatedBy: string;
  updatedAt: string;
}

export interface DashboardMetrics {
  totalUsers: number;
  referralsToday: number;
  totalToPayUsd: number;
  totalPaidUsd: number;
  blockedCheaters: number;
  pendingWithdrawalsCount: number;
}

export interface PeriodDataPoint {
  label: string;
  referrals: number;
  payoutsUsd: number;
  newUsers: number;
}
