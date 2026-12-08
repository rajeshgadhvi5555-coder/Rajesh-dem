import { Menu, Sun, Moon, LogOut, Bot } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppLanguage } from '../types';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const {
    t,
    language,
    setLanguage,
    theme,
    setTheme,
    signOut,
    activeNav,
    setActiveNav,
    config,
  } = useApp();

  function getBreadcrumbTitle(): string {
    if (activeNav.startsWith('custom:')) {
      const id = activeNav.slice(7);
      const found = config.customModules.find((m) => m.id === id);
      return found ? found.name : 'Custom Module';
    }
    return t.nav[activeNav as keyof typeof t.nav] || t.appTitle;
  }

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 py-3 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base lg:text-lg font-semibold text-slate-900 dark:text-white truncate">
            {getBreadcrumbTitle()}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['gu', 'hi', 'en'] as AppLanguage[]).map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => setLanguage(lng)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === lng
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lng === 'gu' ? 'ગુજ' : lng === 'hi' ? 'हिं' : 'EN'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'light' ? t.common.darkMode : t.common.lightMode}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {activeNav !== 'ai' && (
          <button
            type="button"
            onClick={() => setActiveNav('ai')}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="w-4 h-4" />
            <span>{t.nav.ai}</span>
          </button>
        )}

        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          title={t.common.signOut}
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden md:inline">{t.common.signOut}</span>
        </button>
      </div>
    </header>
  );
}
