import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: 'green' | 'red';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  defaultReason?: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  confirmTone = 'red',
  requireReason = false,
  reasonLabel = 'Motif',
  reasonPlaceholder = 'Saisissez la raison précise...',
  defaultReason = '',
  onCancel,
  onConfirm,
}) => {
  const [reason, setReason] = useState(defaultReason);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason(defaultReason);
      setError('');
    }
  }, [open, defaultReason]);

  if (!open) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 3) {
      setError('Veuillez saisir au moins 3 caractères.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-md bg-[#111714] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="modal-title" className="text-lg font-semibold text-white">
              {title}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer la fenêtre"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {requireReason && (
            <div className="space-y-2">
              <label htmlFor="modal-reason" className="block text-sm font-medium text-slate-200">
                {reasonLabel}
              </label>
              <textarea
                id="modal-reason"
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                placeholder={reasonPlaceholder}
                className="w-full rounded-lg bg-[#090D0B] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
              />
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              Annuler
            </button>
            <button
              type="submit"
              className={`min-h-[44px] px-5 py-2 rounded-lg text-sm font-semibold text-white transition-colors whitespace-nowrap ${
                confirmTone === 'green'
                  ? 'bg-[#16A34A] hover:bg-[#15803D]'
                  : 'bg-[#DC2626] hover:bg-[#B91C1C]'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
