import React, { useMemo, useState } from 'react';
import { Lock, Search, Unlock } from 'lucide-react';
import { AppUser, PlatformSettings, UserStatus } from '../types/admin';
import { formatFc, formatUsd } from '../utils/adminLogic';

interface UsersPanelProps {
  users: AppUser[];
  settings: PlatformSettings;
  onRequestBlock: (user: AppUser) => void;
  onUnblock: (userId: string) => void;
}

export const UsersPanel: React.FC<UsersPanelProps> = ({
  users,
  settings,
  onRequestBlock,
  onUnblock,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.phone.includes(q) &&
        !u.deviceFingerprint.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, statusFilter, search]);

  const statusText = (s: UserStatus) => {
    if (s === 'active') return 'Actif';
    if (s === 'flagged') return 'Suspect';
    return 'Bloqué';
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#090D0B] border border-white/[0.08] rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'active', label: 'Actifs' },
              { id: 'flagged', label: 'Suspects' },
              { id: 'blocked', label: 'Bloqués' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-[#16A34A] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, +243 ou appareil..."
            aria-label="Rechercher un utilisateur"
            className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-white">Aucun utilisateur trouvé</p>
          <p className="text-xs text-slate-400">
            Essayez un autre nom ou réinitialisez le filtre d’état.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-[#111714] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400 bg-[#090D0B]/40">
                    <th className="py-3.5 px-4">Nom & Appareil</th>
                    <th className="py-3.5 px-4">Téléphone SMS</th>
                    <th className="py-3.5 px-4 text-right">Solde actuel</th>
                    <th className="py-3.5 px-4">Inscription</th>
                    <th className="py-3.5 px-4">Statut / Risque</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {filtered.map((user) => (
                    <tr key={user.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-white block">{user.fullName}</span>
                        <span className="text-xs text-slate-400 font-mono">
                          {user.deviceFingerprint} · {user.referralCount} invits
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-200">
                        {user.phone}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono tabular-nums font-semibold text-white block">
                          {formatUsd(user.balanceUsd)}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          {formatFc(user.balanceUsd, settings.usdToFcRate)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-300">
                        {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-medium ${
                            user.status === 'active'
                              ? 'text-[#22C55E]'
                              : user.status === 'flagged'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }`}
                        >
                          {statusText(user.status)} · Risque {user.riskScore}%
                        </span>
                        {user.blockReason && (
                          <span className="block text-xs text-slate-400 mt-0.5 max-w-[220px] truncate">
                            {user.blockReason}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {user.status === 'blocked' ? (
                          <button
                            type="button"
                            onClick={() => onUnblock(user.id)}
                            aria-label={`Débloquer ${user.fullName}`}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#17201B] hover:bg-[#1E2A23] border border-white/15 text-[#22C55E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Débloquer</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestBlock(user)}
                            aria-label={`Bloquer ${user.fullName}`}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Bloquer</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((user) => (
              <div
                key={user.id}
                className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-white">{user.fullName}</p>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">{user.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold font-mono tabular-nums text-white">
                      {formatUsd(user.balanceUsd)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-400">
                      {formatFc(user.balanceUsd, settings.usdToFcRate)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  <span
                    className={`font-medium ${
                      user.status === 'active'
                        ? 'text-[#22C55E]'
                        : user.status === 'flagged'
                          ? 'text-amber-400'
                          : 'text-red-400'
                    }`}
                  >
                    {statusText(user.status)} · Risque {user.riskScore}%
                  </span>
                  <span className="font-mono">
                    Inscrit le {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>

                {user.blockReason && (
                  <p className="text-xs text-red-300">{user.blockReason}</p>
                )}

                {user.status === 'blocked' ? (
                  <button
                    type="button"
                    onClick={() => onUnblock(user.id)}
                    className="w-full min-h-[44px] rounded-lg bg-[#17201B] border border-white/15 text-[#22C55E] text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Débloquer ce compte</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRequestBlock(user)}
                    className="w-full min-h-[44px] rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Bloquer ce compte</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
