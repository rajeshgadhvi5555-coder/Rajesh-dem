import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Plus, Database, Trash2, FileCheck2, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatINR,
  formatNumber,
  getMonthPrefix,
  getTodayIso,
  getWeekBounds,
} from '../utils/defaults';
import {
  buildActivitiesSheet,
  buildAdsSheet,
  buildCalendarSheet,
  buildLeadsSheet,
  buildSocialSheet,
  exportMultiSheetExcel,
} from '../utils/exportExcel';

type DateRangeMode = 'today' | 'week' | 'month' | 'custom';

const CHART_COLORS = ['#C8102E', '#0F172A', '#2563EB', '#16A34A', '#D97706', '#7C3AED'];

export function DashboardView() {
  const {
    t,
    profile,
    config,
    activities,
    socialPosts,
    adCampaigns,
    calendarItems,
    leads,
    setActiveNav,
    loadDemoData,
    clearDemoData,
  } = useApp();

  const today = getTodayIso();
  const [rangeMode, setRangeMode] = useState<DateRangeMode>('month');
  const [customFrom, setCustomFrom] = useState(getMonthPrefix() + '-01');
  const [customTo, setCustomTo] = useState(today);
  const [busyDemo, setBusyDemo] = useState(false);

  const visibleCards = useMemo(
    () => new Set(config.dashboardVisibleCards || []),
    [config.dashboardVisibleCards]
  );

  function isInRange(dateStr: string): boolean {
    if (!dateStr) return false;
    if (rangeMode === 'today') return dateStr === today;
    if (rangeMode === 'week') {
      const { start, end } = getWeekBounds(today);
      return dateStr >= start && dateStr <= end;
    }
    if (rangeMode === 'month') return dateStr.startsWith(getMonthPrefix(today));
    return dateStr >= customFrom && dateStr <= customTo;
  }

  const filteredActivities = useMemo(
    () => activities.filter((a) => isInRange(a.activityDate)),
    [activities, rangeMode, customFrom, customTo, today]
  );

  const filteredSocial = useMemo(
    () => socialPosts.filter((s) => isInRange(s.date)),
    [socialPosts, rangeMode, customFrom, customTo, today]
  );

  const filteredLeads = useMemo(
    () => leads.filter((l) => isInRange(l.enquiryDate)),
    [leads, rangeMode, customFrom, customTo, today]
  );

  const todayActivitiesList = useMemo(
    () => activities.filter((a) => a.activityDate === today),
    [activities, today]
  );

  const completedTasks = filteredActivities.filter((a) => a.status === 'Completed').length;
  const pendingTasks = filteredActivities.filter(
    (a) => a.status === 'Pending' || a.status === 'In Progress' || a.status === 'On Hold'
  ).length;
  const overdueTasks = activities.filter(
    (a) => a.activityDate < today && a.status !== 'Completed' && a.status !== 'Archived'
  ).length;

  const socialPublished = filteredSocial.filter((s) => s.status === 'Published').length;
  const reelsCreated = filteredSocial.filter(
    (s) =>
      s.contentType.toLowerCase().includes('reel') ||
      s.contentType.toLowerCase().includes('video')
  ).length;

  const metaCampaigns = adCampaigns.filter((c) => c.platform.toLowerCase().includes('meta'));
  const googleCampaigns = adCampaigns.filter((c) => c.platform.toLowerCase().includes('google'));

  const metaSpend = metaCampaigns.reduce((s, c) => s + (c.amountSpent || 0), 0);
  const metaLeads = metaCampaigns.reduce((s, c) => s + (c.leads || 0), 0);
  const googleSpend = googleCampaigns.reduce((s, c) => s + (c.amountSpent || 0), 0);
  const googleLeads = googleCampaigns.reduce((s, c) => s + (c.leads || 0), 0);

  const totalBudget = adCampaigns.reduce((s, c) => s + (c.totalBudget || 0), 0);
  const totalSpent = adCampaigns.reduce((s, c) => s + (c.amountSpent || 0), 0);
  const remainingBudget = Math.max(0, totalBudget - totalSpent);
  const totalWhatsapp = adCampaigns.reduce((s, c) => s + (c.whatsappEnquiries || 0), 0);
  const totalAdLeads = adCampaigns.reduce((s, c) => s + (c.leads || 0), 0);
  const totalLeadsDisplay = Math.max(filteredLeads.length, totalAdLeads);

  const hasDemoRecords =
    activities.some((a) => a.isDemo) ||
    socialPosts.some((s) => s.isDemo) ||
    adCampaigns.some((c) => c.isDemo) ||
    leads.some((l) => l.isDemo);

  const hasAnyRecords =
    activities.length > 0 ||
    socialPosts.length > 0 ||
    adCampaigns.length > 0 ||
    leads.length > 0;

  // Monthly Performance Chart Data (grouped by date across filtered activities + leads)
  const dailyTrendData = useMemo(() => {
    const map = new Map<string, { date: string; tasks: number; completed: number; leads: number }>();
    filteredActivities.forEach((a) => {
      const curr = map.get(a.activityDate) || { date: a.activityDate, tasks: 0, completed: 0, leads: 0 };
      curr.tasks += 1;
      if (a.status === 'Completed') curr.completed += 1;
      map.set(a.activityDate, curr);
    });
    filteredLeads.forEach((l) => {
      const curr = map.get(l.enquiryDate) || { date: l.enquiryDate, tasks: 0, completed: 0, leads: 0 };
      curr.leads += 1;
      map.set(l.enquiryDate, curr);
    });
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredActivities, filteredLeads]);

  const campaignChartData = useMemo(
    () =>
      adCampaigns.map((c) => ({
        name: c.campaignName.length > 18 ? `${c.campaignName.slice(0, 18)}…` : c.campaignName,
        spend: c.amountSpent,
        leads: c.leads,
        whatsapp: c.whatsappEnquiries,
      })),
    [adCampaigns]
  );

  const leadSourceData = useMemo(() => {
    const counts = new Map<string, number>();
    filteredLeads.forEach((l) => {
      counts.set(l.leadSource, (counts.get(l.leadSource) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredLeads]);

  async function handleDemoLoad() {
    setBusyDemo(true);
    try {
      await loadDemoData();
    } finally {
      setBusyDemo(false);
    }
  }

  async function handleDemoClear() {
    setBusyDemo(true);
    try {
      await clearDemoData();
    } finally {
      setBusyDemo(false);
    }
  }

  async function handleExportFullSnapshot() {
    await exportMultiSheetExcel(
      [
        buildActivitiesSheet(activities),
        buildSocialSheet(socialPosts),
        buildAdsSheet(adCampaigns),
        buildCalendarSheet(calendarItems),
        buildLeadsSheet(leads),
      ],
      `Digital_Manager_Pro_Dashboard_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  const kpiCards: { key: string; label: string; value: string; sub: string; tone?: string }[] = [
    {
      key: 'todayActivities',
      label: t.dashboard.todayActivities,
      value: formatNumber(todayActivitiesList.length),
      sub: `${todayActivitiesList.filter((a) => a.status === 'Completed').length} completed today`,
    },
    {
      key: 'completedTasks',
      label: t.dashboard.completedTasks,
      value: formatNumber(completedTasks),
      sub: `In selected range`,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      key: 'pendingTasks',
      label: t.dashboard.pendingTasks,
      value: formatNumber(pendingTasks),
      sub: `Active backlog`,
      tone: 'text-amber-600 dark:text-amber-400',
    },
    {
      key: 'overdueTasks',
      label: t.dashboard.overdueTasks,
      value: formatNumber(overdueTasks),
      sub: `Past due date`,
      tone: overdueTasks > 0 ? 'text-red-600 dark:text-red-400' : undefined,
    },
    {
      key: 'socialPublished',
      label: t.dashboard.socialPublished,
      value: formatNumber(socialPublished),
      sub: `${filteredSocial.length} total social items`,
    },
    {
      key: 'reelsCreated',
      label: t.dashboard.reelsCreated,
      value: formatNumber(reelsCreated),
      sub: `Reels & video edits`,
    },
    {
      key: 'metaAdsSpend',
      label: t.dashboard.metaAdsSpend,
      value: formatINR(metaSpend),
      sub: `${formatNumber(metaLeads)} leads`,
    },
    {
      key: 'googleAdsSpend',
      label: t.dashboard.googleAdsSpend,
      value: formatINR(googleSpend),
      sub: `${formatNumber(googleLeads)} leads`,
    },
    {
      key: 'totalLeads',
      label: t.dashboard.totalLeads,
      value: formatNumber(totalLeadsDisplay),
      sub: `${formatNumber(filteredLeads.length)} CRM entries`,
    },
    {
      key: 'whatsappEnquiries',
      label: t.dashboard.whatsappEnquiries,
      value: formatNumber(totalWhatsapp),
      sub: `From ad campaigns`,
    },
    {
      key: 'totalBudget',
      label: t.dashboard.totalBudget,
      value: formatINR(totalBudget),
      sub: `${adCampaigns.length} campaigns`,
    },
    {
      key: 'amountSpent',
      label: t.dashboard.amountSpent,
      value: formatINR(totalSpent),
      sub: totalBudget > 0 ? `${Math.round((totalSpent / totalBudget) * 100)}% utilized` : '0% utilized',
    },
    {
      key: 'remainingBudget',
      label: t.dashboard.remainingBudget,
      value: formatINR(remainingBudget),
      sub: `Available balance`,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
  ].filter((c) => visibleCards.size === 0 || visibleCards.has(c.key));

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.dashboard.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.dashboard.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['today', 'week', 'month', 'custom'] as DateRangeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setRangeMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  rangeMode === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mode === 'today'
                  ? t.common.today
                  : mode === 'week'
                  ? t.common.thisWeek
                  : mode === 'month'
                  ? t.common.thisMonth
                  : t.common.customRange}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportFullSnapshot}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{t.common.exportExcel}</span>
          </button>
        </div>
      </div>

      {rangeMode === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <label className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <span>{t.common.from}:</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <span>{t.common.to}:</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </label>
        </div>
      )}

      {/* Demo Data Banner (Explicit & Removable) */}
      {(!hasAnyRecords || hasDemoRecords) && (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {hasDemoRecords
                ? `${t.common.demoDataBadge} Active`
                : 'Start Entering Dealership Operations or Load Sample Records'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {hasDemoRecords
                ? 'Sample Mahindra dealership records are clearly marked and can be deleted cleanly in one click whenever you want.'
                : 'Your database is clean. Add your real tasks manually, or load sample Mahindra dealership records to explore reports and charts.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!hasAnyRecords && (
              <button
                type="button"
                disabled={busyDemo}
                onClick={handleDemoLoad}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span>{t.common.loadDemoData}</span>
              </button>
            )}
            {hasDemoRecords && (
              <button
                type="button"
                disabled={busyDemo}
                onClick={handleDemoClear}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.common.clearDemoData}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveNav('activities')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t.activities.addTitle}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveNav('eod')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
        >
          <FileCheck2 className="w-4 h-4 text-red-600" />
          <span>{t.nav.eod}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveNav('leads')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t.leads.addTitle}</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.key}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {card.label}
            </div>
            <div
              className={`text-2xl font-bold font-mono-tabular tracking-tight ${
                card.tone || 'text-slate-900 dark:text-white'
              }`}
            >
              {card.value}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Interactive Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            {t.dashboard.monthlyPerformance}
          </h3>
          {dailyTrendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              {t.common.noRecords}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="tasks"
                    name="Total Tasks"
                    stroke="#0F172A"
                    fill="#CBD5E1"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#16A34A"
                    fill="#BBF7D0"
                  />
                  <Area
                    type="monotone"
                    dataKey="leads"
                    name="Leads"
                    stroke="#C8102E"
                    fill="#FECACA"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            {t.dashboard.leadSourceBreakdown}
          </h3>
          {leadSourceData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              {t.common.noRecords}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leadSourceData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={82}
                    label
                  >
                    {leadSourceData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-12 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            {t.dashboard.campaignPerformance}
          </h3>
          {campaignChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              {t.common.noRecords}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaignChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="spend" name="Spend (₹)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="leads" name="Leads" fill="#C8102E" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="whatsapp" name="WhatsApp" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
