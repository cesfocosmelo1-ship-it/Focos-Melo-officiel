import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ShieldAlert, X } from 'lucide-react';
import {
  AdminTab,
  AppUser,
  DashboardMetrics,
  PlatformSettings,
  ReferralRecord,
  StatsPeriod,
  WithdrawalRequest,
} from '../types/admin';
import { computePeriodStats, formatFc, formatUsd } from '../utils/adminLogic';

interface DashboardOverviewProps {
  metrics: DashboardMetrics;
  users: AppUser[];
  referrals: ReferralRecord[];
  withdrawals: WithdrawalRequest[];
  settings: PlatformSettings;
  onNavigate: (tab: AdminTab) => void;
  onApproveWithdrawal: (withdrawalId: string) => void;
  onRequestRejectWithdrawal: (withdrawal: WithdrawalRequest) => void;
  onRequestBlockUser: (user: AppUser) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  metrics,
  users,
  referrals,
  withdrawals,
  settings,
  onNavigate,
  onApproveWithdrawal,
  onRequestRejectWithdrawal,
  onRequestBlockUser,
}) => {
  const [period, setPeriod] = useState<StatsPeriod>('day');

  const chartData = useMemo(
    () => computePeriodStats(users, referrals, withdrawals, period),
    [users, referrals, withdrawals, period]
  );

  const maxReferrals = Math.max(1, ...chartData.map((d) => d.referrals));
  const maxPayouts = Math.max(1, ...chartData.map((d) => d.payoutsUsd));

  const pendingWithdrawals = useMemo(
    () => withdrawals.filter((w) => w.status === 'pending').slice(0, 4),
    [withdrawals]
  );

  const flaggedUsers = useMemo(
    () => users.filter((u) => u.status === 'flagged').slice(0, 4),
    [users]
  );

  return (
    <div className="space-y-6">
      {/* 5 Boss KPI Cards */}
      <section aria-label="Indicateurs clés" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">Total utilisateurs</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums">
            {metrics.totalUsers.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-400">Comptes vérifiés par SMS</p>
        </div>

        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">Invitations aujourd’hui</p>
          <p className="text-2xl font-bold text-[#22C55E] font-mono tabular-nums">
            {metrics.referralsToday.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-400">
            {formatUsd(settings.signupBonusUsd)} + {formatUsd(settings.firstTaskBonusUsd)} par invité
          </p>
        </div>

        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">Total à payer</p>
          <p className="text-2xl font-bold text-amber-400 font-mono tabular-nums">
            {formatUsd(metrics.totalToPayUsd)}
          </p>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            {formatFc(metrics.totalToPayUsd, settings.usdToFcRate)} · {metrics.pendingWithdrawalsCount} demandes
          </p>
        </div>

        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">Total déjà payé</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums">
            {formatUsd(metrics.totalPaidUsd)}
          </p>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            {formatFc(metrics.totalPaidUsd, settings.usdToFcRate)} versés
          </p>
        </div>

        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-1.5 sm:col-span-2 xl:col-span-1">
          <p className="text-xs font-medium text-slate-400">Tricheurs bloqués</p>
          <p className="text-2xl font-bold text-red-400 font-mono tabular-nums">
            {metrics.blockedCheaters.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-400">
            {flaggedUsers.length} suspect(s) à vérifier
          </p>
        </div>
      </section>

      {/* Statistics Chart + Period Switcher */}
      <section className="bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Statistiques d’activité et paiements
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Invitations enregistrées et montants Mobile Money validés
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#090D0B] border border-white/[0.08] rounded-lg self-start">
            {(
              [
                { id: 'day', label: 'Par jour' },
                { id: 'week', label: 'Par semaine' },
                { id: 'month', label: 'Par mois' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  period === opt.id
                    ? 'bg-[#16A34A] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8">
            <div className="h-52 flex items-end gap-2 sm:gap-4 pt-6 pb-2 border-b border-white/[0.08]">
              {chartData.map((point) => {
                const refHeight =
                  point.referrals === 0
                    ? 2
                    : Math.max(12, Math.round((point.referrals / maxReferrals) * 140));
                const payHeight =
                  point.payoutsUsd === 0
                    ? 2
                    : Math.max(12, Math.round((point.payoutsUsd / maxPayouts) * 140));
                return (
                  <div key={point.label} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                    <div className="w-full flex items-end justify-center gap-1.5 h-[148px]">
                      <div
                        title={`${point.referrals} invitations`}
                        style={{ height: `${refHeight}px` }}
                        className={`w-3 sm:w-5 rounded-t ${
                          point.referrals === 0 ? 'bg-white/15' : 'bg-[#22C55E]'
                        }`}
                      />
                      <div
                        title={`${formatUsd(point.payoutsUsd)} payés`}
                        style={{ height: `${payHeight}px` }}
                        className={`w-3 sm:w-5 rounded-t ${
                          point.payoutsUsd === 0 ? 'bg-white/15' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400 truncate max-w-full">
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-5 pt-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#22C55E]" aria-hidden="true" />
                Invitations
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-slate-500/70" aria-hidden="true" />
                Paiements validés ($)
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-4 lg:pt-0 lg:pl-5">
            <p className="text-xs font-medium text-slate-400">Détail de la période</p>
            <div className="divide-y divide-white/[0.06]">
              {chartData.slice(-4).map((point) => (
                <div
                  key={point.label}
                  className="py-2 flex items-center justify-between text-xs gap-2"
                >
                  <span className="text-slate-300 truncate">{point.label}</span>
                  <span className="font-mono tabular-nums text-slate-200 whitespace-nowrap">
                    {point.referrals} inv · {formatUsd(point.payoutsUsd)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Action Queues: Pending Withdrawals & Fraud Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pending Withdrawals */}
        <section className="bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Retraits à valider</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Orange Money · Airtel Money · M-Pesa
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('withdrawals')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22C55E] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Tout voir</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingWithdrawals.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              Aucune demande de retrait en attente.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {pendingWithdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span className="truncate">{wd.userName}</span>
                      <span className="text-slate-500">·</span>
                      <span className="font-mono tabular-nums text-[#22C55E]">
                        {formatUsd(wd.amountUsd)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                      {wd.provider} · {wd.phone} · {formatFc(wd.amountUsd, settings.usdToFcRate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApproveWithdrawal(wd.id)}
                      aria-label={`Valider le retrait de ${wd.userName}`}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Valider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestRejectWithdrawal(wd)}
                      aria-label={`Refuser le retrait de ${wd.userName}`}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#17201B] hover:bg-red-950/70 border border-white/10 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Refuser</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Anti-Fraud Queue */}
        <section className="bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Alertes anti-triche</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-comptes, même appareil ou rafales SMS
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22C55E] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Gérer les comptes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {flaggedUsers.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              Aucun compte suspect signalé pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {flaggedUsers.map((user) => (
                <div
                  key={user.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">{user.fullName}</span>
                      <span className="text-xs font-mono text-amber-300 tabular-nums">
                        Risque {user.riskScore}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono truncate">
                      {user.phone} · Appareil {user.deviceFingerprint} · Solde {formatUsd(user.balanceUsd)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRequestBlockUser(user)}
                    aria-label={`Bloquer ${user.fullName}`}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
                  >
                    Bloquer
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
