import { useState } from 'react';
import { ShieldCheck, BarChart3, CalendarDays, Bot, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppLanguage } from '../types';
import showroomHeroImg from '../assets/images/dealership_showroom_hero_1796714660723.jpg';

export function AuthGate() {
  const { t, language, setLanguage, signIn } = useApp();
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSignIn() {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await signIn();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      if (raw.includes('auth/unauthorized-domain')) {
        setErrorMsg(
          `Domain "${window.location.hostname}" is not yet authorized in Firebase Authentication. Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4 flex items-center justify-between gap-4">
        <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          {t.appTitle}
        </span>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['gu', 'hi', 'en'] as AppLanguage[]).map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => setLanguage(lng)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === lng
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lng === 'gu' ? 'ગુજરાતી' : lng === 'hi' ? 'हिन्दी' : 'English'}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-red-600 dark:text-red-400 tracking-wide">
              {t.appSubtitle}
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {t.auth.welcomeTitle}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {t.auth.welcomeDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <BarChart3 className="w-5 h-5 text-red-600" />
              <div className="text-sm font-semibold">Meta & Google Ads ROI</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Auto CPL, spend & lead pipeline
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <CalendarDays className="w-5 h-5 text-red-600" />
              <div className="text-sm font-semibold">PV / EV / CV Calendar</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Drag-and-drop content planning
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <Bot className="w-5 h-5 text-red-600" />
              <div className="text-sm font-semibold">My AI Digital Manager</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Gujarati, Hindi & English assistant
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <FileSpreadsheet className="w-5 h-5 text-red-600" />
              <div className="text-sm font-semibold">EOD & Excel Exports</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                1-click .xlsx & PDF reports
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              {signingIn ? t.common.loading : t.auth.signInGoogle}
            </button>

            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{t.auth.securityNote}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 relative min-h-[340px]">
            <img
              src={showroomHeroImg}
              alt="Modern automobile dealership showroom"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-6 text-white">
              <p className="text-xs text-slate-300">Enterprise Dealership Marketing OS</p>
              <p className="text-lg font-semibold mt-1">
                Daily Operations · Paid Ads · Lead Pipeline · Automated EOD
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
