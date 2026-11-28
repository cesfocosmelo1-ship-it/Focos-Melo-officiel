import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { PlatformSettings } from '../types/admin';
import { formatFc, formatUsd } from '../utils/adminLogic';

interface SettingsPanelProps {
  settings: PlatformSettings;
  adminPassword: string;
  isFirebaseConnected: boolean;
  onSaveSettings: (next: Omit<PlatformSettings, 'updatedAt' | 'updatedBy'>) => void;
  onChangeAdminPassword: (nextPassword: string) => void;
  onConnectGoogleFirebase: () => Promise<void>;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  adminPassword,
  isFirebaseConnected,
  onSaveSettings,
  onChangeAdminPassword,
  onConnectGoogleFirebase,
}) => {
  const [signupBonusUsd, setSignupBonusUsd] = useState(String(settings.signupBonusUsd));
  const [firstTaskBonusUsd, setFirstTaskBonusUsd] = useState(String(settings.firstTaskBonusUsd));
  const [minWithdrawalUsd, setMinWithdrawalUsd] = useState(String(settings.minWithdrawalUsd));
  const [usdToFcRate, setUsdToFcRate] = useState(String(settings.usdToFcRate));
  const [maxAccountsPerDevice, setMaxAccountsPerDevice] = useState(
    String(settings.maxAccountsPerDevice)
  );
  const [newPassword, setNewPassword] = useState(adminPassword);
  const [error, setError] = useState('');

  useEffect(() => {
    setSignupBonusUsd(String(settings.signupBonusUsd));
    setFirstTaskBonusUsd(String(settings.firstTaskBonusUsd));
    setMinWithdrawalUsd(String(settings.minWithdrawalUsd));
    setUsdToFcRate(String(settings.usdToFcRate));
    setMaxAccountsPerDevice(String(settings.maxAccountsPerDevice));
  }, [settings]);

  const totalReferralPreview =
    (Number(signupBonusUsd) || 0) + (Number(firstTaskBonusUsd) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPwd = newPassword.trim();
    if (trimmedPwd !== adminPassword && trimmedPwd.length < 6) {
      setError('Le mot de passe Patron doit contenir au moins 6 caractères.');
      return;
    }
    try {
      onSaveSettings({
        signupBonusUsd: Number(signupBonusUsd),
        firstTaskBonusUsd: Number(firstTaskBonusUsd),
        minWithdrawalUsd: Number(minWithdrawalUsd),
        usdToFcRate: Number(usdToFcRate),
        maxAccountsPerDevice: Number(maxAccountsPerDevice),
      });
      if (trimmedPwd !== adminPassword) {
        onChangeAdminPassword(trimmedPwd);
      }
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-7 bg-[#111714] border border-white/[0.08] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-white">Règles de rémunération & retraits</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Modifiez en temps réel les montants de parrainage, le seuil de retrait et le taux USD/FC
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="cfg-signup-bonus" className="block text-xs font-medium text-slate-300">
              Bonus inscription invité ($)
            </label>
            <input
              id="cfg-signup-bonus"
              type="number"
              step="0.25"
              min="0"
              max="100"
              value={signupBonusUsd}
              onChange={(e) => setSignupBonusUsd(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-task-bonus" className="block text-xs font-medium text-slate-300">
              Bonus 1ère tâche complétée ($)
            </label>
            <input
              id="cfg-task-bonus"
              type="number"
              step="0.25"
              min="0"
              max="500"
              value={firstTaskBonusUsd}
              onChange={(e) => setFirstTaskBonusUsd(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-min-withdraw" className="block text-xs font-medium text-slate-300">
              Minimum de retrait ($)
            </label>
            <input
              id="cfg-min-withdraw"
              type="number"
              step="1"
              min="1"
              max="1000"
              value={minWithdrawalUsd}
              onChange={(e) => setMinWithdrawalUsd(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-fc-rate" className="block text-xs font-medium text-slate-300">
              Taux de conversion (1 $ en FC)
            </label>
            <input
              id="cfg-fc-rate"
              type="number"
              step="10"
              min="100"
              max="100000"
              value={usdToFcRate}
              onChange={(e) => setUsdToFcRate(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-max-devices" className="block text-xs font-medium text-slate-300">
              Comptes max par téléphone
            </label>
            <input
              id="cfg-max-devices"
              type="number"
              step="1"
              min="1"
              max="20"
              value={maxAccountsPerDevice}
              onChange={(e) => setMaxAccountsPerDevice(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-admin-pwd" className="block text-xs font-medium text-slate-300">
              Mot de passe Patron
            </label>
            <input
              id="cfg-admin-pwd"
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-lg bg-[#090D0B] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>
        </div>

        <div className="rounded-lg bg-[#090D0B] border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <span className="text-slate-400 block text-xs">Total parrainage valide</span>
            <span className="font-mono font-bold text-[#22C55E] tabular-nums">
              {formatUsd(totalReferralPreview)} ({formatFc(totalReferralPreview, Number(usdToFcRate) || 2850)})
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-xs">Seuil minimum Mobile Money</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {formatUsd(Number(minWithdrawalUsd) || 10)} ({formatFc(Number(minWithdrawalUsd) || 10, Number(usdToFcRate) || 2850)})
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          <span>Enregistrer les paramètres</span>
        </button>
      </form>

      {/* Firebase Synchronization Panel */}
      <section className="xl:col-span-5 bg-[#111714] border border-white/[0.08] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">Synchronisation Firebase</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isFirebaseConnected
              ? 'Connecté à Firestore en temps réel. Toutes vos validations, blocages et paramètres sont enregistrés dans le cloud.'
              : 'Mode console locale actif. Connectez votre compte Google Administrateur pour synchroniser en direct avec Firestore.'}
          </p>
        </div>

        <div className="rounded-lg bg-[#090D0B] border border-white/[0.08] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">État Firestore</span>
            <span className={`font-medium ${isFirebaseConnected ? 'text-[#22C55E]' : 'text-amber-400'}`}>
              {isFirebaseConnected ? 'Synchronisé' : 'Local / Hors ligne'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Dernière mise à jour</span>
            <span className="font-mono text-slate-300">
              {new Date(settings.updatedAt).toLocaleDateString('fr-FR')}
            </span>
          </div>
        </div>

        {!isFirebaseConnected && (
          <button
            type="button"
            onClick={() => void onConnectGoogleFirebase()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#17201B] hover:bg-[#1E2A23] border border-white/15 text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            Connecter Google Admin (Firebase)
          </button>
        )}
      </section>
    </div>
  );
};
