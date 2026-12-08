import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { ActivitiesView } from './components/ActivitiesView';
import { SocialMediaView } from './components/SocialMediaView';
import { AdsManagementView } from './components/AdsManagementView';
import { ContentCalendarView } from './components/ContentCalendarView';
import { LeadsView } from './components/LeadsView';
import { EodReportView } from './components/EodReportView';
import { ReportingCenterView } from './components/ReportingCenterView';
import { AiAssistantView } from './components/AiAssistantView';
import { SettingsView } from './components/SettingsView';
import { CustomModuleView } from './components/CustomModuleView';

function WorkspaceShell() {
  const { authReady, user, dataLoading, activeNav, config, t } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        {t.common.loading}
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  function renderMainContent() {
    if (dataLoading) {
      return (
        <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {t.common.loading}
        </div>
      );
    }

    if (activeNav.startsWith('custom:')) {
      const id = activeNav.slice(7);
      const mod = config.customModules.find((m) => m.id === id);
      if (mod) return <CustomModuleView moduleDef={mod} />;
    }

    switch (activeNav) {
      case 'dashboard':
        return <DashboardView />;
      case 'activities':
        return <ActivitiesView />;
      case 'social':
        return <SocialMediaView />;
      case 'ads':
        return <AdsManagementView />;
      case 'calendar':
        return <ContentCalendarView />;
      case 'leads':
        return <LeadsView />;
      case 'eod':
        return <EodReportView />;
      case 'reports':
        return <ReportingCenterView />;
      case 'ai':
        return <AiAssistantView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
