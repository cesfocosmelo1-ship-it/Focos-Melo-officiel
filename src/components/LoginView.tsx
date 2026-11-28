import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

interface LoginViewProps {
  expectedPassword: string;
  authError: string;
  isGoogleLoading: boolean;
  onPasswordLogin: () => void;
  onGoogleLogin: () => Promise<void>;
}

export const LoginView: React.FC<LoginViewProps> = ({
  expectedPassword,
  authError,
  isGoogleLoading,
  onPasswordLogin,
  onGoogleLogin,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setLocalError('Veuillez saisir le mot de passe administrateur.');
      return;
    }
    if (password.trim() !== expectedPassword) {
      setLocalError('Mot de passe incorrect. Accès réservé au patron.');
      return;
    }
    setLocalError('');
    onPasswordLogin();
  };

  return (
    <main className="min-h-screen bg-[#090D0B] text-[#F4F7F5] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-[#111714] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#16A34A]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            CashInvite Kinshasa
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Console privée du patron. Connectez-vous pour gérer les retraits Mobile Money, les utilisateurs et l’anti-fraude.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="admin-password" className="block text-sm font-medium text-slate-200">
              Mot de passe Patron
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (localError) setLocalError('');
                }}
                placeholder="Entrez le mot de passe"
                autoComplete="current-password"
                className="w-full min-h-[46px] rounded-lg bg-[#090D0B] border border-white/15 pl-10 pr-11 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-400 hover:text-white rounded-md"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Code initial configurable dans Paramètres : <span className="font-mono text-slate-200">Kinshasa2026!</span>
            </p>
          </div>

          {(localError || authError) && (
            <div
              role="alert"
              className="rounded-lg bg-red-950/60 border border-red-500/30 px-3.5 py-2.5 text-sm text-red-200"
            >
              {localError || authError}
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Accéder au tableau de bord
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="px-3 text-xs text-slate-400">ou synchronisation Firebase</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <button
          type="button"
          onClick={() => void onGoogleLogin()}
          disabled={isGoogleLoading}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#17201B] hover:bg-[#1E2A23] border border-white/15 text-sm font-medium text-white transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {isGoogleLoading ? 'Connexion en cours...' : 'Connexion Google Admin (Firebase)'}
        </button>
      </div>
    </main>
  );
};
