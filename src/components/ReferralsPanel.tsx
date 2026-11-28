import React, { useMemo, useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { AppUser, FraudFlag, ReferralRecord } from '../types/admin';
import { formatUsd, getReferralTotalEarned } from '../utils/adminLogic';

interface ReferralsPanelProps {
  referrals: ReferralRecord[];
  users: AppUser[];
  onRequestBlockUser: (user: AppUser) => void;
}

export const ReferralsPanel: React.FC<ReferralsPanelProps> = ({
  referrals,
  users,
  onRequestBlockUser,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'completed' | 'pending_task' | 'fraud'>('all');

  const userMap = useMemo(() => {
    const map = new Map<string, AppUser>();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return referrals.filter((r) => {
      if (filterMode === 'completed' && !r.taskBonusPaid) return false;
      if (filterMode === 'pending_task' && r.firstTaskCompleted) return false;
      if (filterMode === 'fraud' && r.fraudFlag === 'none') return false;
      if (
        q &&
        !r.referrerName.toLowerCase().includes(q) &&
        !r.referredUserName.toLowerCase().includes(q) &&
        !r.referredPhone.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [referrals, filterMode, search]);

  const fraudLabel = (flag: FraudFlag) => {
    if (flag === 'none') return 'Valide';
    if (flag === 'same_device') return 'Même appareil';
    if (flag === 'burst_signup') return 'Rafale SMS';
    return 'Bloqué';
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#090D0B] border border-white/[0.08] rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'completed', label: '5 $ complets' },
              { id: 'pending_task', label: 'En attente 1ère tâche' },
              { id: 'fraud', label: 'Suspects / Bloqués' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === tab.id
                  ? 'bg-[#16A34A] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Parrain, invité ou +243..."
            aria-label="Rechercher un parrainage"
            className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-[#111714] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400 bg-[#090D0B]/40">
                <th className="py-3.5 px-4">Parrain (Invitant)</th>
                <th className="py-3.5 px-4">Invité & Téléphone</th>
                <th className="py-3.5 px-4">Étape 1 · Inscription</th>
                <th className="py-3.5 px-4">Étape 2 · 1ère Tâche</th>
                <th className="py-3.5 px-4 text-right">Total versé</th>
                <th className="py-3.5 px-4">Contrôle Fraude</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.map((ref) => {
                const invitedUser = userMap.get(ref.referredUserId);
                const earned = getReferralTotalEarned(ref);
                return (
                  <tr key={ref.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">
                      {ref.referrerName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-200 block">{ref.referredUserName}</span>
                      <span className="text-xs text-slate-400 font-mono tabular-nums">
                        {ref.referredPhone}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                      <span className={ref.signupPaid ? 'text-[#22C55E]' : 'text-slate-400'}>
                        {ref.signupPaid
                          ? `+${formatUsd(ref.signupBonusUsd)} versé`
                          : 'En attente'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                      <span className={ref.taskBonusPaid ? 'text-[#22C55E]' : 'text-amber-400'}>
                        {ref.taskBonusPaid
                          ? `+${formatUsd(ref.taskBonusUsd)} versé`
                          : 'Tâche non finie'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-white">
                      {formatUsd(earned)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-medium ${
                          ref.fraudFlag === 'none'
                            ? 'text-[#22C55E]'
                            : ref.fraudFlag === 'blocked'
                              ? 'text-red-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {fraudLabel(ref.fraudFlag)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {invitedUser && invitedUser.status !== 'blocked' ? (
                        <button
                          type="button"
                          onClick={() => onRequestBlockUser(invitedUser)}
                          aria-label={`Bloquer ${invitedUser.fullName}`}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#17201B] hover:bg-red-950/70 border border-white/10 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Bloquer</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Bloqué</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((ref) => {
          const invitedUser = userMap.get(ref.referredUserId);
          const earned = getReferralTotalEarned(ref);
          return (
            <div
              key={ref.id}
              className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {ref.referrerName} → {ref.referredUserName}
                  </p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{ref.referredPhone}</p>
                </div>
                <span className="text-base font-bold font-mono tabular-nums text-[#22C55E]">
                  {formatUsd(earned)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/[0.06]">
                <div>
                  <span className="text-slate-400 block">Inscription</span>
                  <span className="font-mono text-[#22C55E]">
                    {ref.signupPaid ? `+${formatUsd(ref.signupBonusUsd)}` : 'En attente'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">1ère Tâche</span>
                  <span
                    className={`font-mono ${
                      ref.taskBonusPaid ? 'text-[#22C55E]' : 'text-amber-400'
                    }`}
                  >
                    {ref.taskBonusPaid ? `+${formatUsd(ref.taskBonusUsd)}` : 'Non complétée'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span
                  className={`text-xs font-medium ${
                    ref.fraudFlag === 'none'
                      ? 'text-[#22C55E]'
                      : ref.fraudFlag === 'blocked'
                        ? 'text-red-400'
                        : 'text-amber-400'
                  }`}
                >
                  Contrôle : {fraudLabel(ref.fraudFlag)}
                </span>
                {invitedUser && invitedUser.status !== 'blocked' && (
                  <button
                    type="button"
                    onClick={() => onRequestBlockUser(invitedUser)}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
                  >
                    Bloquer
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
