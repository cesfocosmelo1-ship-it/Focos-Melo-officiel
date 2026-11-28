import React, { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import {
  AppUser,
  BroadcastNotification,
  NotificationSegment,
  PlatformSettings,
} from '../types/admin';
import { countRecipientsForSegment } from '../utils/adminLogic';

interface NotificationsPanelProps {
  notifications: BroadcastNotification[];
  users: AppUser[];
  settings: PlatformSettings;
  onSendNotification: (input: {
    title: string;
    messageFr: string;
    messageLn?: string;
    segment: NotificationSegment;
  }) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  notifications,
  users,
  settings,
  onSendNotification,
}) => {
  const [title, setTitle] = useState('');
  const [messageFr, setMessageFr] = useState('');
  const [messageLn, setMessageLn] = useState('');
  const [segment, setSegment] = useState<NotificationSegment>('all');
  const [formError, setFormError] = useState('');

  const estimatedRecipients = useMemo(
    () => countRecipientsForSegment(users, segment, settings.minWithdrawalUsd),
    [users, segment, settings.minWithdrawalUsd]
  );

  const segmentLabel = (s: NotificationSegment) => {
    if (s === 'all') return 'Tous les comptes non bloqués';
    if (s === 'active') return 'Comptes actifs uniquement';
    return `Éligibles au retrait (>= ${settings.minWithdrawalUsd} $)`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onSendNotification({
        title,
        messageFr,
        messageLn: messageLn || undefined,
        segment,
      });
      setTitle('');
      setMessageFr('');
      setMessageLn('');
      setFormError('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur d’envoi.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-5 bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Envoyer une notification</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Diffusion push directe sur les téléphones des utilisateurs à Kinshasa
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="notif-segment" className="block text-xs font-medium text-slate-300">
              Audience cible ({estimatedRecipients} destinataires)
            </label>
            <select
              id="notif-segment"
              value={segment}
              onChange={(e) => setSegment(e.target.value as NotificationSegment)}
              className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
            >
              <option value="all">Tous les utilisateurs non bloqués</option>
              <option value="active">Utilisateurs actifs uniquement</option>
              <option value="eligible_payout">
                Prêts pour retrait ({settings.minWithdrawalUsd} $+)
              </option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notif-title" className="block text-xs font-medium text-slate-300">
              Titre de l’alerte
            </label>
            <input
              id="notif-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Bonus parrainage activé ce week-end"
              className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notif-fr" className="block text-xs font-medium text-slate-300">
              Message en Français
            </label>
            <textarea
              id="notif-fr"
              rows={3}
              value={messageFr}
              onChange={(e) => setMessageFr(e.target.value)}
              placeholder="Ex. Invitez vos amis aujourd’hui et recevez 5 $ sur M-Pesa ou Orange Money !"
              className="w-full rounded-lg bg-[#090D0B] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notif-ln" className="block text-xs font-medium text-slate-300">
              Traduction Lingala (optionnel)
            </label>
            <textarea
              id="notif-ln"
              rows={2}
              value={messageLn}
              onChange={(e) => setMessageLn(e.target.value)}
              placeholder="Ex. Bengisa baninga na yo lelo mpe zwa 5 $ na M-Pesa..."
              className="w-full rounded-lg bg-[#090D0B] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Envoyer à {estimatedRecipients} utilisateurs</span>
          </button>
        </form>
      </section>

      {/* Sent Broadcasts History */}
      <section className="xl:col-span-7 bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Historique des diffusions</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {notifications.length} campagne(s) envoyée(s)
          </p>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            Aucune notification envoyée pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {notifications.map((n) => (
              <div key={n.id} className="py-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {new Date(n.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{n.messageFr}</p>
                {n.messageLn && (
                  <p className="text-xs text-[#22C55E]/90 leading-relaxed">
                    Lingala : {n.messageLn}
                  </p>
                )}
                <p className="text-xs text-slate-400 font-mono tabular-nums">
                  {segmentLabel(n.segment)} · {n.recipientCount} destinataires · Par {n.sentBy}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
