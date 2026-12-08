import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Save,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Copy,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppLanguage, EodReport } from '../types';
import { formatINR, formatNumber, getTodayIso } from '../utils/defaults';
import { buildEodSheet, exportSingleSheetExcel } from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';

export function EodReportView() {
  const {
    t,
    language,
    profile,
    activities,
    socialPosts,
    adCampaigns,
    leads,
    eodReports,
    saveEodReport,
    deleteEodReport,
    getIdToken,
  } = useApp();

  const today = getTodayIso();
  const [reportDate, setReportDate] = useState(today);
  const [reportLang, setReportLang] = useState<AppLanguage>(language);
  const [achievements, setAchievements] = useState('');
  const [issuesChallenges, setIssuesChallenges] = useState('');
  const [pendingTomorrow, setPendingTomorrow] = useState('');
  const [overallPerformance, setOverallPerformance] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [status, setStatus] = useState<'Draft' | 'Finalized'>('Draft');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Auto-computed strictly from real saved records for reportDate
  const computed = useMemo(() => {
    const dayActivities = activities.filter((a) => a.activityDate === reportDate);
    const totalTasks = dayActivities.length;
    const completedTasks = dayActivities.filter((a) => a.status === 'Completed').length;
    const pendingTasks = dayActivities.filter(
      (a) => a.status === 'Pending' || a.status === 'In Progress' || a.status === 'On Hold'
    ).length;
    const overdueTasks = activities.filter(
      (a) => a.activityDate < reportDate && a.status !== 'Completed' && a.status !== 'Archived'
    ).length;

    const daySocial = socialPosts.filter(
      (p) => p.date === reportDate || p.publishedDate === reportDate
    );
    const postsPublished = daySocial.filter((p) => p.status === 'Published').length;
    const reelsVideosCreated = daySocial.filter(
      (p) =>
        p.contentType.toLowerCase().includes('reel') ||
        p.contentType.toLowerCase().includes('video')
    ).length;

    const activeAds = adCampaigns.filter((c) => c.status === 'Active');
    const totalAdSpend = adCampaigns.reduce((s, c) => s + (c.amountSpent || 0), 0);
    const dayLeads = leads.filter((l) => l.enquiryDate === reportDate);

    return {
      dayActivities,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      socialActivitiesCount: daySocial.length,
      postsPublished,
      reelsVideosCreated,
      adActivitiesCount: activeAds.length,
      totalAdSpend,
      leadsGenerated: dayLeads.length,
      daySocial,
      activeAds,
      dayLeads,
    };
  }, [activities, socialPosts, adCampaigns, leads, reportDate]);

  // Populate from saved report if one exists for reportDate, otherwise compile deterministic baseline from saved records
  useEffect(() => {
    const saved = eodReports.find((r) => r.reportDate === reportDate);
    if (saved) {
      setEditingId(saved.id);
      setReportLang(saved.language);
      setAchievements(saved.achievements || '');
      setIssuesChallenges(saved.issuesChallenges || '');
      setPendingTomorrow(saved.pendingTomorrow || '');
      setOverallPerformance(saved.overallPerformance || '');
      setAiSummary(saved.aiSummary || '');
      setStatus(saved.status === 'Finalized' ? 'Finalized' : 'Draft');
    } else {
      setEditingId(undefined);
      setStatus('Draft');
      const completedNames = computed.dayActivities
        .filter((a) => a.status === 'Completed')
        .map((a) => `- ${a.activityName} (${a.vehicleModel || a.department})`)
        .join('\n');
      const pendingNames = computed.dayActivities
        .filter((a) => a.status !== 'Completed')
        .map((a) => `- ${a.activityName} [${a.status}]`)
        .join('\n');
      const overdueNames = activities
        .filter((a) => a.activityDate < reportDate && a.status !== 'Completed')
        .slice(0, 8)
        .map((a) => `- ${a.activityName} (Due: ${a.activityDate})`)
        .join('\n');

      setAchievements(completedNames || 'No completed tasks logged for this date yet.');
      setIssuesChallenges(overdueNames || 'No overdue tasks recorded.');
      setPendingTomorrow(pendingNames || 'No pending tasks queued from today.');
      setOverallPerformance(
        `${computed.completedTasks}/${computed.totalTasks} tasks completed · ${computed.postsPublished} social posts published · ${computed.leadsGenerated} leads logged on ${reportDate}.`
      );
      setAiSummary('');
    }
  }, [reportDate, eodReports, computed.dayActivities, computed.completedTasks, computed.totalTasks, computed.postsPublished, computed.leadsGenerated, activities]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function handleGenerateAiSummary() {
    setAiLoading(true);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/ai/eod-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          language: reportLang,
          reportDate,
          dealershipName: profile?.dealershipName || 'Mahindra Dealership',
          metrics: {
            totalTasks: computed.totalTasks,
            completedTasks: computed.completedTasks,
            pendingTasks: computed.pendingTasks,
            overdueTasks: computed.overdueTasks,
            socialActivitiesCount: computed.socialActivitiesCount,
            postsPublished: computed.postsPublished,
            reelsVideosCreated: computed.reelsVideosCreated,
            adActivitiesCount: computed.adActivitiesCount,
            totalAdSpend: computed.totalAdSpend,
            leadsGenerated: computed.leadsGenerated,
          },
          records: {
            activities: computed.dayActivities.map((a) => ({
              name: a.activityName,
              dept: a.department,
              model: a.vehicleModel,
              status: a.status,
              remarks: a.remarks,
            })),
            social: computed.daySocial.map((s) => ({
              platform: s.platform,
              model: s.vehicleModel,
              type: s.contentType,
              status: s.status,
            })),
            ads: computed.activeAds.map((c) => ({
              name: c.campaignName,
              platform: c.platform,
              spent: c.amountSpent,
              leads: c.leads,
            })),
            leads: computed.dayLeads.map((l) => ({
              model: l.vehicleModel,
              source: l.leadSource,
              status: l.status,
            })),
          },
        }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'AI generation failed');
      }
      const data = (await resp.json()) as {
        achievements?: string;
        issuesChallenges?: string;
        pendingTomorrow?: string;
        overallPerformance?: string;
        aiSummary?: string;
      };
      if (data.achievements) setAchievements(data.achievements);
      if (data.issuesChallenges) setIssuesChallenges(data.issuesChallenges);
      if (data.pendingTomorrow) setPendingTomorrow(data.pendingTomorrow);
      if (data.overallPerformance) setOverallPerformance(data.overallPerformance);
      if (data.aiSummary) setAiSummary(data.aiSummary);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI summary error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSave(targetStatus: 'Draft' | 'Finalized') {
    setSaving(true);
    try {
      const id = await saveEodReport(
        {
          reportDate,
          language: reportLang,
          totalTasks: computed.totalTasks,
          completedTasks: computed.completedTasks,
          pendingTasks: computed.pendingTasks,
          overdueTasks: computed.overdueTasks,
          socialActivitiesCount: computed.socialActivitiesCount,
          postsPublished: computed.postsPublished,
          reelsVideosCreated: computed.reelsVideosCreated,
          adActivitiesCount: computed.adActivitiesCount,
          totalAdSpend: computed.totalAdSpend,
          leadsGenerated: computed.leadsGenerated,
          achievements,
          issuesChallenges,
          pendingTomorrow,
          overallPerformance,
          aiSummary,
          status: targetStatus,
        },
        editingId
      );
      setEditingId(id);
      setStatus(targetStatus);
      showToast(t.common.saved);
    } finally {
      setSaving(false);
    }
  }

  function buildCurrentReportObj(): EodReport {
    return {
      id: editingId || `eod_${reportDate}`,
      ownerId: profile?.ownerId || '',
      reportDate,
      language: reportLang,
      totalTasks: computed.totalTasks,
      completedTasks: computed.completedTasks,
      pendingTasks: computed.pendingTasks,
      overdueTasks: computed.overdueTasks,
      socialActivitiesCount: computed.socialActivitiesCount,
      postsPublished: computed.postsPublished,
      reelsVideosCreated: computed.reelsVideosCreated,
      adActivitiesCount: computed.adActivitiesCount,
      totalAdSpend: computed.totalAdSpend,
      leadsGenerated: computed.leadsGenerated,
      achievements,
      issuesChallenges,
      pendingTomorrow,
      overallPerformance,
      aiSummary,
      status,
    };
  }

  function buildPlainTextReport(): string {
    return [
      `${profile?.dealershipName || 'Mahindra Dealership'} — Daily EOD Report (${reportDate})`,
      `1. Total Tasks: ${computed.totalTasks}`,
      `2. Completed Tasks: ${computed.completedTasks}`,
      `3. Pending Tasks: ${computed.pendingTasks}`,
      `4. Overdue Tasks: ${computed.overdueTasks}`,
      `5. Social Media Activities: ${computed.socialActivitiesCount}`,
      `6. Posts Published: ${computed.postsPublished}`,
      `7. Reels & Videos Created: ${computed.reelsVideosCreated}`,
      `8. Advertising Activities: ${computed.adActivitiesCount}`,
      `9. Total Advertising Spend: ${formatINR(computed.totalAdSpend)}`,
      `10. Leads Generated: ${computed.leadsGenerated}`,
      `\n11. Achievements:\n${achievements}`,
      `\n12. Issues & Challenges:\n${issuesChallenges}`,
      `\n13. Pending Work for Tomorrow:\n${pendingTomorrow}`,
      `\n14. Overall Daily Performance:\n${overallPerformance}`,
      aiSummary ? `\nAI Summary:\n${aiSummary}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(buildPlainTextReport());
    showToast(t.common.copied);
  }

  async function handleShare() {
    const text = buildPlainTextReport();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `EOD Report — ${reportDate}`,
          text,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    await navigator.clipboard.writeText(text);
    showToast(t.common.copied);
  }

  async function handleDownloadExcel() {
    await exportSingleSheetExcel(
      buildEodSheet(buildCurrentReportObj()),
      `EOD_Report_${reportDate}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  function handleDownloadPdf() {
    exportTableToPdf({
      title: `Daily End-of-Day Report (${reportDate})`,
      subtitle: `Generated by ${profile?.displayName || 'Digital Marketing Manager'} | Status: ${status}`,
      dealershipName: profile?.dealershipName || 'Mahindra Dealership',
      headers: ['Section', 'Details'],
      rows: [
        ['1. Total Tasks', computed.totalTasks],
        ['2. Completed Tasks', computed.completedTasks],
        ['3. Pending Tasks', computed.pendingTasks],
        ['4. Overdue Tasks', computed.overdueTasks],
        ['5. Social Media Activities', computed.socialActivitiesCount],
        ['6. Posts Published', computed.postsPublished],
        ['7. Reels & Videos Created', computed.reelsVideosCreated],
        ['8. Advertising Activities', computed.adActivitiesCount],
        ['9. Total Advertising Spend', formatINR(computed.totalAdSpend)],
        ['10. Leads Generated', computed.leadsGenerated],
        ['11. Important Achievements', achievements],
        ['12. Issues & Challenges', issuesChallenges],
        ['13. Pending Work for Tomorrow', pendingTomorrow],
        ['14. Overall Daily Performance', overallPerformance],
        ['AI Executive Summary', aiSummary || '—'],
      ],
      fileName: `EOD_Report_${reportDate}.pdf`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.eod.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.eod.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono-tabular"
          />
          <select
            value={reportLang}
            onChange={(e) => setReportLang(e.target.value as AppLanguage)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          >
            <option value="gu">ગુજરાતી AI</option>
            <option value="hi">हिन्दी AI</option>
            <option value="en">English AI</option>
          </select>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAiSummary}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Bot className="w-4 h-4" />
            <span>{aiLoading ? t.common.loading : t.eod.generateAiSummary}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
          {toast}
        </div>
      )}

      {/* Metrics 1 to 10 (Live Auto-Calculated) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: '1. Total Tasks', val: formatNumber(computed.totalTasks) },
          { label: '2. Completed', val: formatNumber(computed.completedTasks) },
          { label: '3. Pending', val: formatNumber(computed.pendingTasks) },
          { label: '4. Overdue', val: formatNumber(computed.overdueTasks) },
          { label: '5. Social Activities', val: formatNumber(computed.socialActivitiesCount) },
          { label: '6. Posts Published', val: formatNumber(computed.postsPublished) },
          { label: '7. Reels & Videos', val: formatNumber(computed.reelsVideosCreated) },
          { label: '8. Active Ad Campaigns', val: formatNumber(computed.adActivitiesCount) },
          { label: '9. Total Ad Spend', val: formatINR(computed.totalAdSpend) },
          { label: '10. Leads Today', val: formatNumber(computed.leadsGenerated) },
        ].map((m) => (
          <div
            key={m.label}
            className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.label}</div>
            <div className="text-lg font-bold font-mono-tabular mt-0.5 text-slate-900 dark:text-white">
              {m.val}
            </div>
          </div>
        ))}
      </div>

      {/* Sections 11-14 + AI Summary (Editable) */}
      <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.eod.achievements}
            </label>
            <textarea
              rows={4}
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.eod.issuesChallenges}
            </label>
            <textarea
              rows={4}
              value={issuesChallenges}
              onChange={(e) => setIssuesChallenges(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.eod.pendingTomorrow}
            </label>
            <textarea
              rows={4}
              value={pendingTomorrow}
              onChange={(e) => setPendingTomorrow(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              {t.eod.overallPerformance}
            </label>
            <textarea
              rows={4}
              value={overallPerformance}
              onChange={(e) => setOverallPerformance(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            {t.eod.aiSummaryTitle}
          </label>
          <textarea
            rows={4}
            value={aiSummary}
            onChange={(e) => setAiSummary(e.target.value)}
            placeholder="Click 'Generate AI Summary' to write an executive summary in Hindi, Gujarati, or English using your real records."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Draft')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Save className="w-4 h-4" />
              <span>{t.eod.saveReport}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Finalized')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.eod.finalizeReport}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-4 h-4 text-red-600" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Copy className="w-4 h-4" />
              <span>{t.common.copy}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.common.share}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Saved Reports History */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 no-print">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{t.eod.savedReports}</h3>
        {eodReports.length === 0 ? (
          <p className="text-xs text-slate-400">{t.common.noRecords}</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {eodReports.map((rep) => (
              <div key={rep.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setReportDate(rep.reportDate)}
                  className="text-left hover:text-red-600 font-medium"
                >
                  <span className="font-mono-tabular font-semibold">{rep.reportDate}</span>
                  <span className="text-slate-500">
                    {' '}· {rep.completedTasks}/{rep.totalTasks} tasks · {rep.leadsGenerated} leads · {rep.status}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t.common.confirmDelete)) deleteEodReport(rep.id);
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
