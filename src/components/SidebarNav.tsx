import React, { useState } from 'react';
import {
  Banknote,
  Bell,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { AdminTab } from '../types/admin';

interface SidebarNavProps {
  activeTab: AdminTab;
  pendingWithdrawalsCount: number;
  flaggedCount: number;
  syncLabel: string;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
}

interface NavItem {
  id: AdminTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  pendingWithdrawalsCount,
  flaggedCount,
  syncLabel,
  onSelectTab,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Vue d’ensemble', shortLabel: 'Accueil', icon: LayoutDashboard },
    {
      id: 'withdrawals',
      label: 'Retraits Mobile',
      shortLabel: 'Retraits',
      icon: Banknote,
      badge: pendingWithdrawalsCount,
    },
    {
      id: 'users',
      label: 'Utilisateurs',
      shortLabel: 'Comptes',
      icon: Users,
      badge: flaggedCount,
    },
    { id: 'referrals', label: 'Parrainages', shortLabel: 'Invits', icon: Share2 },
    { id: 'tasks', label: 'Tâches', shortLabel: 'Tâches', icon: CheckSquare },
    { id: 'notifications', label: 'Notifications', shortLabel: 'Messages', icon: Bell },
    { id: 'settings', label: 'Paramètres', shortLabel: 'Réglages', icon: Settings },
  ];

  const primaryMobileTabs = navItems.slice(0, 4);

  const handleNavClick = (tab: AdminTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 bg-[#111714] border-r border-white/[0.08] min-h-screen sticky top-0 h-screen justify-between">
        <div className="p-5 space-y-6">
          <div className="px-2">
            <span className="text-lg font-bold tracking-tight text-white block whitespace-nowrap">
              CashInvite Admin
            </span>
            <span className="text-xs text-slate-400 block mt-0.5">{syncLabel}</span>
          </div>

          <nav aria-label="Navigation principale" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                    active
                      ? 'bg-[#16A34A] text-white'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                        active ? 'bg-black/25 text-white' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay for extra tabs */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/75 flex flex-col justify-end">
          <div className="bg-[#111714] border-t border-white/10 rounded-t-2xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <span className="text-base font-semibold text-white">Menu Patron</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {navItems.slice(4).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`min-h-[48px] flex items-center gap-3 px-4 rounded-lg text-sm font-medium transition-colors ${
                      active ? 'bg-[#16A34A] text-white' : 'text-slate-200 bg-[#17201B]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="min-h-[48px] flex items-center gap-3 px-4 rounded-lg text-sm font-medium text-red-300 bg-[#17201B] mt-2"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (compact <= 64px) */}
      <nav
        aria-label="Navigation mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#111714]/95 backdrop-blur border-t border-white/[0.08] px-2 flex items-center justify-around"
      >
        {primaryMobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative min-h-[44px] min-w-[56px] flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-xs font-medium ${
                active ? 'text-[#22C55E]' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">{item.shortLabel}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute top-1 right-1.5 min-w-[16px] h-4 px-1 rounded bg-[#16A34A] text-[10px] font-mono tabular-nums text-white flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Plus d'options"
          className={`min-h-[44px] min-w-[56px] flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-xs font-medium ${
            ['tasks', 'notifications', 'settings'].includes(activeTab)
              ? 'text-[#22C55E]'
              : 'text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5 shrink-0" />
          <span className="whitespace-nowrap">Plus</span>
        </button>
      </nav>
    </>
  );
};
