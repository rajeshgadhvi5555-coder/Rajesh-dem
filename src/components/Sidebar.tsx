import {
  LayoutDashboard,
  ClipboardList,
  Share2,
  Megaphone,
  CalendarDays,
  Users,
  FileCheck2,
  BarChart3,
  Bot,
  Settings,
  Layers,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ActiveNavKey } from '../types';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { t, activeNav, setActiveNav, config, profile, language } = useApp();
  const disabled = new Set(config.disabledCoreModules || []);

  const coreItems: { key: ActiveNavKey; id: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { key: 'activities', id: 'activities', label: t.nav.activities, icon: ClipboardList },
    { key: 'social', id: 'social', label: t.nav.social, icon: Share2 },
    { key: 'ads', id: 'ads', label: t.nav.ads, icon: Megaphone },
    { key: 'calendar', id: 'calendar', label: t.nav.calendar, icon: CalendarDays },
    { key: 'leads', id: 'leads', label: t.nav.leads, icon: Users },
    { key: 'eod', id: 'eod', label: t.nav.eod, icon: FileCheck2 },
    { key: 'reports', id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { key: 'ai', id: 'ai', label: t.nav.ai, icon: Bot },
    { key: 'settings', id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const customModules = (config.customModules || []).filter((m) => m.enabled);

  function handleSelect(key: ActiveNavKey) {
    setActiveNav(key);
    onCloseMobile();
  }

  const navContent = (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-64">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white truncate">
            {t.appTitle}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {profile?.dealershipName || 'Mahindra Dealership'}
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {coreItems
          .filter((item) => item.id === 'dashboard' || item.id === 'settings' || !disabled.has(item.id))
          .map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelect(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
                  isActive
                    ? 'bg-red-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

        {customModules.length > 0 && (
          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <div className="px-3 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
              Custom Modules
            </div>
            {customModules.map((mod) => {
              const key: ActiveNavKey = `custom:${mod.id}`;
              const isActive = activeNav === key;
              const label =
                language === 'hi' && mod.labelHi
                  ? mod.labelHi
                  : language === 'gu' && mod.labelGu
                  ? mod.labelGu
                  : mod.name;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-red-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <div className="font-medium text-slate-700 dark:text-slate-200 truncate">
          {profile?.displayName || 'Manager'}
        </div>
        <div className="truncate">{profile?.email}</div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
