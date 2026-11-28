import React, { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { MobileMoneyProvider, PlatformSettings, WithdrawalRequest, WithdrawalStatus } from '../types/admin';
import { formatFc, formatUsd } from '../utils/adminLogic';

interface WithdrawalsPanelProps {
  withdrawals: WithdrawalRequest[];
  settings: PlatformSettings;
  onApprove: (withdrawalId: string) => void;
  onRequestReject: (withdrawal: WithdrawalRequest) => void;
}

export const WithdrawalsPanel: React.FC<WithdrawalsPanelProps> = ({
  withdrawals,
  settings,
  onApprove,
  onRequestReject,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | WithdrawalStatus>('pending');
  const [providerFilter, setProviderFilter] = useState<'all' | MobileMoneyProvider>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return withdrawals.filter((w) => {
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (providerFilter !== 'all' && w.provider !== providerFilter) return false;
      if (q && !w.userName.toLowerCase().includes(q) && !w.phone.includes(q)) return false;
      return true;
    });
  }, [withdrawals, statusFilter, providerFilter, search]);

  const statusLabel = (s: WithdrawalStatus) => {
    if (s === 'pending') return 'En attente';
    if (s === 'approved') return 'Validé';
    return 'Refusé';
  };

  return (
    <div className="space-y-5">
      {/* Filters Toolbar */}
      <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-[#090D0B] border border-white/[0.08] rounded-lg">
            {(
              [
                { id: 'pending', label: 'En attente' },
                { id: 'approved', label: 'Validés' },
                { id: 'rejected', label: 'Refusés' },
                { id: 'all', label: 'Tous' },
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

          <label htmlFor="provider-filter" className="sr-only">
            Filtrer par opérateur Mobile Money
          </label>
          <select
            id="provider-filter"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value as 'all' | MobileMoneyProvider)}
            className="min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-xs font-medium text-white focus:outline-none focus:border-[#22C55E]"
          >
            <option value="all">Tous opérateurs</option>
            <option value="Orange Money">Orange Money</option>
            <option value="Airtel Money">Airtel Money</option>
            <option value="M-Pesa">M-Pesa</option>
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom ou numéro +243..."
            aria-label="Rechercher une demande de retrait"
            className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#111714] border border-white/[0.08] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-white">Aucune demande correspondante</p>
          <p className="text-xs text-slate-400">
            Modifiez vos filtres pour consulter les retraits Orange Money, Airtel Money ou M-Pesa.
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
                    <th className="py-3.5 px-4">Utilisateur</th>
                    <th className="py-3.5 px-4">Opérateur & Numéro</th>
                    <th className="py-3.5 px-4 text-right">Montant ($)</th>
                    <th className="py-3.5 px-4 text-right">Équivalent FC</th>
                    <th className="py-3.5 px-4">Statut</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {filtered.map((wd) => (
                    <tr key={wd.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-white block">{wd.userName}</span>
                        <span className="text-xs text-slate-400 font-mono">
                          {new Date(wd.createdAt).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-slate-200 block">{wd.provider}</span>
                        <span className="text-xs text-slate-400 font-mono tabular-nums">
                          {wd.phone}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-white">
                        {formatUsd(wd.amountUsd)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {formatFc(wd.amountUsd, settings.usdToFcRate)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-medium ${
                            wd.status === 'approved'
                              ? 'text-[#22C55E]'
                              : wd.status === 'pending'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }`}
                        >
                          {statusLabel(wd.status)}
                        </span>
                        {wd.rejectionReason && (
                          <span className="block text-xs text-slate-400 mt-0.5 max-w-[200px] truncate">
                            {wd.rejectionReason}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {wd.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onApprove(wd.id)}
                              aria-label={`Valider le retrait de ${wd.userName}`}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Valider</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestReject(wd)}
                              aria-label={`Refuser le retrait de ${wd.userName}`}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#17201B] hover:bg-red-950/70 border border-white/10 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Refuser</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Traité</span>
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
            {filtered.map((wd) => (
              <div
                key={wd.id}
                className="bg-[#111714] border border-white/[0.08] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-white">{wd.userName}</p>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      {wd.provider} · {wd.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold font-mono tabular-nums text-[#22C55E]">
                      {formatUsd(wd.amountUsd)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-400">
                      {formatFc(wd.amountUsd, settings.usdToFcRate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.06]">
                  <span
                    className={`font-medium ${
                      wd.status === 'approved'
                        ? 'text-[#22C55E]'
                        : wd.status === 'pending'
                          ? 'text-amber-400'
                          : 'text-red-400'
                    }`}
                  >
                    Statut : {statusLabel(wd.status)}
                  </span>
                  <span className="text-slate-400 font-mono">
                    {new Date(wd.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>

                {wd.rejectionReason && (
                  <p className="text-xs text-red-300">{wd.rejectionReason}</p>
                )}

                {wd.status === 'pending' && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onApprove(wd.id)}
                      className="min-h-[44px] rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Valider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestReject(wd)}
                      className="min-h-[44px] rounded-lg bg-[#17201B] border border-white/10 text-red-300 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <X className="w-4 h-4" />
                      <span>Refuser</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
