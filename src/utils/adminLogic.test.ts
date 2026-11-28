import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approveWithdrawalInState,
  computeDashboardMetrics,
  computePeriodStats,
  countRecipientsForSegment,
  formatFc,
  formatUsd,
  getReferralTotalEarned,
  rejectWithdrawalInState,
  setUserBlockStatusInState,
  validateAndBuildNotification,
  validateAndBuildTask,
  validatePlatformSettings,
} from './adminLogic';
import { AppUser, ReferralRecord, WithdrawalRequest } from '../types/admin';

const NOW = new Date('2026-11-28T12:00:00.000Z');
const NOW_ISO = NOW.toISOString();

const sampleUsers: AppUser[] = [
  {
    id: 'usr_1',
    fullName: 'Patrick Mukendi',
    phone: '+243812345678',
    balanceUsd: 14.5,
    totalEarnedUsd: 34.5,
    referralCount: 5,
    status: 'active',
    riskScore: 8,
    deviceFingerprint: 'dev-a1',
    createdAt: '2026-11-28T08:00:00.000Z',
    updatedAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 'usr_2',
    fullName: 'Grâce Mbuyi',
    phone: '+243998765432',
    balanceUsd: 4.0,
    totalEarnedUsd: 14.0,
    referralCount: 2,
    status: 'flagged',
    riskScore: 68,
    deviceFingerprint: 'dev-b2',
    createdAt: '2026-11-27T10:00:00.000Z',
    updatedAt: '2026-11-27T10:00:00.000Z',
  },
  {
    id: 'usr_3',
    fullName: 'Kévin Ilunga',
    phone: '+243841112233',
    balanceUsd: 12.0,
    totalEarnedUsd: 12.0,
    referralCount: 3,
    status: 'blocked',
    blockReason: 'Multi-comptes même téléphone',
    riskScore: 95,
    deviceFingerprint: 'dev-c3',
    createdAt: '2026-11-25T10:00:00.000Z',
    updatedAt: '2026-11-26T10:00:00.000Z',
  },
];

const sampleReferrals: ReferralRecord[] = [
  {
    id: 'ref_1',
    referrerId: 'usr_1',
    referrerName: 'Patrick Mukendi',
    referredUserId: 'usr_2',
    referredUserName: 'Grâce Mbuyi',
    referredPhone: '+243998765432',
    signupBonusUsd: 1,
    taskBonusUsd: 4,
    signupPaid: true,
    firstTaskCompleted: true,
    taskBonusPaid: true,
    fraudFlag: 'none',
    createdAt: '2026-11-28T09:15:00.000Z',
    updatedAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'ref_2',
    referrerId: 'usr_1',
    referrerName: 'Patrick Mukendi',
    referredUserId: 'usr_3',
    referredUserName: 'Kévin Ilunga',
    referredPhone: '+243841112233',
    signupBonusUsd: 1,
    taskBonusUsd: 4,
    signupPaid: true,
    firstTaskCompleted: false,
    taskBonusPaid: false,
    fraudFlag: 'same_device',
    createdAt: '2026-11-26T11:00:00.000Z',
    updatedAt: '2026-11-26T11:00:00.000Z',
  },
];

const sampleWithdrawals: WithdrawalRequest[] = [
  {
    id: 'wd_1',
    userId: 'usr_1',
    userName: 'Patrick Mukendi',
    phone: '+243812345678',
    provider: 'M-Pesa',
    amountUsd: 15,
    status: 'pending',
    createdAt: '2026-11-28T11:00:00.000Z',
    updatedAt: '2026-11-28T11:00:00.000Z',
  },
  {
    id: 'wd_2',
    userId: 'usr_2',
    userName: 'Grâce Mbuyi',
    phone: '+243998765432',
    provider: 'Airtel Money',
    amountUsd: 10,
    status: 'approved',
    processedBy: 'admin',
    createdAt: '2026-11-27T14:00:00.000Z',
    updatedAt: '2026-11-27T15:00:00.000Z',
  },
];

test('computeDashboardMetrics calculates all 5 boss KPIs accurately', () => {
  const metrics = computeDashboardMetrics(sampleUsers, sampleReferrals, sampleWithdrawals, NOW);
  assert.equal(metrics.totalUsers, 3);
  assert.equal(metrics.referralsToday, 1);
  // pending (15) + non-blocked balances (14.5 + 4.0) = 33.5
  assert.equal(metrics.totalToPayUsd, 33.5);
  assert.equal(metrics.totalPaidUsd, 10);
  assert.equal(metrics.blockedCheaters, 1);
  assert.equal(metrics.pendingWithdrawalsCount, 1);
});

test('approveWithdrawalInState transitions pending withdrawal to approved and updates KPIs', () => {
  const res = approveWithdrawalInState(sampleWithdrawals, 'wd_1', 'boss', NOW_ISO);
  assert.equal(res.updated?.status, 'approved');
  const metrics = computeDashboardMetrics(sampleUsers, sampleReferrals, res.withdrawals, NOW);
  assert.equal(metrics.totalPaidUsd, 25);
  assert.equal(metrics.pendingWithdrawalsCount, 0);
});

test('rejectWithdrawalInState requires reason and refunds user balance', () => {
  assert.throws(() => {
    rejectWithdrawalInState(sampleWithdrawals, sampleUsers, 'wd_1', 'no', 'boss', NOW_ISO);
  });

  const res = rejectWithdrawalInState(
    sampleWithdrawals,
    sampleUsers,
    'wd_1',
    'Numéro M-Pesa non vérifié',
    'boss',
    NOW_ISO
  );
  assert.equal(res.updatedWithdrawal?.status, 'rejected');
  assert.equal(res.refundedUser?.balanceUsd, 29.5);
});

test('setUserBlockStatusInState blocks cheater and flags linked referrals', () => {
  const res = setUserBlockStatusInState(
    sampleUsers,
    sampleReferrals,
    'usr_2',
    true,
    'Faux comptes détectés',
    NOW_ISO
  );
  assert.equal(res.updatedUser?.status, 'blocked');
  assert.equal(res.referrals[0].fraudFlag, 'blocked');
  const unblocked = setUserBlockStatusInState(
    res.users,
    res.referrals,
    'usr_2',
    false,
    '',
    NOW_ISO
  );
  assert.equal(unblocked.updatedUser?.status, 'active');
  assert.equal(unblocked.referrals[0].fraudFlag, 'none');
});

test('getReferralTotalEarned computes 1$ + 4$ = 5$ progression', () => {
  assert.equal(getReferralTotalEarned(sampleReferrals[0]), 5);
  assert.equal(getReferralTotalEarned(sampleReferrals[1]), 1);
});

test('validateAndBuildTask enforces blueprint constraints', () => {
  assert.throws(() =>
    validateAndBuildTask(
      {
        id: 'bad id!',
        title: 'Test',
        category: 'video',
        rewardUsd: 0.5,
        description: 'Regarder une vidéo sponsorisée',
        dailyLimit: 100,
      },
      NOW_ISO
    )
  );
  const task = validateAndBuildTask(
    {
      id: 'task_99',
      title: 'Regarder pub Vodacom',
      category: 'video',
      rewardUsd: 0.75,
      description: 'Regarder 30 secondes de vidéo publicitaire.',
      dailyLimit: 500,
    },
    NOW_ISO
  );
  assert.equal(task.rewardUsd, 0.75);
  assert.equal(task.active, true);
});

test('validateAndBuildNotification counts eligible recipients and enforces bounds', () => {
  assert.equal(countRecipientsForSegment(sampleUsers, 'all', 10), 2);
  assert.equal(countRecipientsForSegment(sampleUsers, 'eligible_payout', 10), 1);

  const notif = validateAndBuildNotification(
    {
      id: 'notif_1',
      title: 'Retraits ouverts',
      messageFr: 'Les paiements Orange Money sont disponibles aujourd’hui.',
      messageLn: 'Bozui mbongo na bino lelo na Orange Money.',
      segment: 'eligible_payout',
      sentBy: 'boss',
    },
    sampleUsers,
    10,
    NOW_ISO
  );
  assert.equal(notif.recipientCount, 1);
});

test('validatePlatformSettings and period stats work cleanly', () => {
  const settings = validatePlatformSettings(
    {
      signupBonusUsd: 1,
      firstTaskBonusUsd: 4,
      minWithdrawalUsd: 10,
      usdToFcRate: 2850,
      maxAccountsPerDevice: 1,
      updatedBy: 'boss',
    },
    NOW_ISO
  );
  assert.equal(settings.usdToFcRate, 2850);
  assert.match(formatUsd(10), /10,00 \$/);
  assert.match(formatFc(10, 2850), /28[\s\u202f]500 FC/);

  const dayStats = computePeriodStats(sampleUsers, sampleReferrals, sampleWithdrawals, 'day', NOW);
  const weekStats = computePeriodStats(sampleUsers, sampleReferrals, sampleWithdrawals, 'week', NOW);
  const monthStats = computePeriodStats(sampleUsers, sampleReferrals, sampleWithdrawals, 'month', NOW);
  assert.equal(dayStats.length, 7);
  assert.equal(weekStats.length, 4);
  assert.equal(monthStats.length, 6);
});
