import { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Printer, Search } from 'lucide-react';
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
  exportSingleSheetExcel,
  type ExcelSheetInput,
} from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';

type ReportType =
  | 'daily_activity'
  | 'weekly_activity'
  | 'monthly_activity'
  | 'social_media'
  | 'meta_ads'
  | 'google_ads'
  | 'lead_generation'
  | 'content_planning'
  | 'segment_performance'
  | 'budget_utilization'
  | 'custom_range';

const REPORT_OPTIONS: { id: ReportType; label: string }[] = [
  { id: 'daily_activity', label: 'Daily Activity Report' },
  { id: 'weekly_activity', label: 'Weekly Activity Report' },
  { id: 'monthly_activity', label: 'Monthly Activity Report' },
  { id: 'social_media', label: 'Social Media Report' },
  { id: 'meta_ads', label: 'Meta Ads Report' },
  { id: 'google_ads', label: 'Google Ads Report' },
  { id: 'lead_generation', label: 'Lead Generation Report' },
  { id: 'content_planning', label: 'Content Planning Report' },
  { id: 'segment_performance', label: 'PV / EV / CV Performance Report' },
  { id: 'budget_utilization', label: 'Budget Utilization Report' },
  { id: 'custom_range', label: 'Custom Date Range Report' },
];

export function ReportingCenterView() {
  const {
    t,
    profile,
    activities,
    socialPosts,
    adCampaigns,
    calendarItems,
    leads,
    updateActivity,
  } = useApp();

  const today = getTodayIso();
  const [selectedReport, setSelectedReport] = useState<ReportType>('daily_activity');
  const [fromDate, setFromDate] = useState(getMonthPrefix(today) + '-01');
  const [toDate, setToDate] = useState(today);
  const [search, setSearch] = useState('');

  const week = getWeekBounds(today);
  const monthPrefix = getMonthPrefix(today);

  const reportDataset = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (selectedReport === 'daily_activity' || selectedReport === 'weekly_activity' || selectedReport === 'monthly_activity' || selectedReport === 'custom_range') {
      const rows = activities.filter((a) => {
        if (selectedReport === 'daily_activity' && a.activityDate !== toDate) return false;
        if (selectedReport === 'weekly_activity' && (a.activityDate < week.start || a.activityDate > week.end)) return false;
        if (selectedReport === 'monthly_activity' && !a.activityDate.startsWith(monthPrefix)) return false;
        if (selectedReport === 'custom_range' && (a.activityDate < fromDate || a.activityDate > toDate)) return false;
        if (q && !`${a.activityName} ${a.department} ${a.vehicleModel} ${a.category} ${a.status}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return {
        kind: 'activities' as const,
        headers: ['Date', 'Activity', 'Dept', 'Model', 'Category', 'Status', 'Remarks'],
        rows: rows.map((r) => ({
          id: r.id,
          cells: [r.activityDate, r.activityName, r.department, r.vehicleModel || '-', r.category, r.status, r.remarks || '-'],
          rawStatus: r.status,
        })),
        sheet: buildActivitiesSheet(rows),
      };
    }

    if (selectedReport === 'social_media') {
      const rows = socialPosts.filter((p) => {
        if (p.date < fromDate || p.date > toDate) return false;
        if (q && !`${p.platform} ${p.vehicleModel} ${p.contentType} ${p.caption}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return {
        kind: 'generic' as const,
        headers: ['Date', 'Platform', 'Model', 'Stage', 'Status', 'Reach', 'Engagement', 'Views'],
        rows: rows.map((p) => ({
          id: p.id,
          cells: [p.date, p.platform, p.vehicleModel || '-', p.contentType, p.status, formatNumber(p.reach), formatNumber(p.engagement), formatNumber(p.views)],
        })),
        sheet: buildSocialSheet(rows),
      };
    }

    if (selectedReport === 'meta_ads' || selectedReport === 'google_ads' || selectedReport === 'budget_utilization') {
      const rows = adCampaigns.filter((c) => {
        if (selectedReport === 'meta_ads' && !c.platform.toLowerCase().includes('meta')) return false;
        if (selectedReport === 'google_ads' && !c.platform.toLowerCase().includes('google')) return false;
        if (q && !`${c.campaignName} ${c.platform} ${c.vehicleModel}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return {
        kind: 'generic' as const,
        headers: ['Campaign', 'Platform', 'Model', 'Budget', 'Spent', 'Remaining', 'Leads', 'CPL'],
        rows: rows.map((c) => {
          const rem = Math.max(0, c.totalBudget - c.amountSpent);
          const cpl = c.leads > 0 ? Math.round(c.amountSpent / c.leads) : 0;
          return {
            id: c.id,
            cells: [c.campaignName, c.platform, c.vehicleModel || '-', formatINR(c.totalBudget), formatINR(c.amountSpent), formatINR(rem), formatNumber(c.leads), formatINR(cpl)],
          };
        }),
        sheet: buildAdsSheet(rows),
      };
    }

    if (selectedReport === 'lead_generation') {
      const rows = leads.filter((l) => {
        if (l.enquiryDate < fromDate || l.enquiryDate > toDate) return false;
        if (q && !`${l.customerName} ${l.vehicleModel} ${l.leadSource} ${l.executiveName} ${l.status}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return {
        kind: 'generic' as const,
        headers: ['Date', 'Customer', 'Phone', 'Model', 'Source', 'Executive', 'Status'],
        rows: rows.map((l) => ({
          id: l.id,
          cells: [l.enquiryDate, l.customerName, l.contactNumber, l.vehicleModel || '-', l.leadSource, l.executiveName || '-', l.status],
        })),
        sheet: buildLeadsSheet(rows),
      };
    }

    if (selectedReport === 'content_planning') {
      const rows = calendarItems.filter((i) => {
        if (i.date < fromDate || i.date > toDate) return false;
        if (q && !`${i.topic} ${i.category} ${i.vehicleModel} ${i.platform}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return {
        kind: 'generic' as const,
        headers: ['Date', 'Segment', 'Model', 'Topic', 'Type', 'Platform', 'Status'],
        rows: rows.map((i) => ({
          id: i.id,
          cells: [i.date, i.category, i.vehicleModel || '-', i.topic, i.creativeType, i.platform, i.status],
        })),
        sheet: buildCalendarSheet(rows),
      };
    }

    // segment_performance (PV / EV / CV)
    const segments = ['PV', 'EV', 'Commercial'];
    const segRows = segments.map((seg) => {
      const actCount = activities.filter((a) => a.department === seg).length;
      const compCount = activities.filter((a) => a.department === seg && a.status === 'Completed').length;
      const calCat = seg === 'Commercial' ? 'CV' : seg;
      const calCount = calendarItems.filter((c) => c.category === calCat).length;
      return {
        id: seg,
        cells: [seg, formatNumber(actCount), formatNumber(compCount), formatNumber(calCount)],
      };
    });
    const segSheet: ExcelSheetInput = {
      name: 'PV EV CV Performance',
      title: 'PV / EV / Commercial Segment Performance',
      columns: [
        { header: 'Segment', key: 'segment', width: 18 },
        { header: 'Activities', key: 'activities', width: 14 },
        { header: 'Completed', key: 'completed', width: 14 },
        { header: 'Planned Content', key: 'content', width: 18 },
      ],
      rows: segRows.map((r) => ({
        segment: r.cells[0],
        activities: Number(r.cells[1].replace(/,/g, '')),
        completed: Number(r.cells[2].replace(/,/g, '')),
        content: Number(r.cells[3].replace(/,/g, '')),
      })),
    };
    return {
      kind: 'generic' as const,
      headers: ['Segment', 'Total Activities', 'Completed', 'Content Planned'],
      rows: segRows,
      sheet: segSheet,
    };
  }, [selectedReport, activities, socialPosts, adCampaigns, calendarItems, leads, fromDate, toDate, search, week, monthPrefix]);

  const currentLabel = REPORT_OPTIONS.find((o) => o.id === selectedReport)?.label || 'Report';

  async function handleExportSingleExcel() {
    await exportSingleSheetExcel(
      reportDataset.sheet,
      `${currentLabel.replace(/\s+/g, '_')}_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  async function handleExportCompleteMonthly() {
    const monthActs = activities.filter((a) => a.activityDate.startsWith(monthPrefix));
    const monthSoc = socialPosts.filter((s) => s.date.startsWith(monthPrefix));
    const monthCal = calendarItems.filter((c) => c.date.startsWith(monthPrefix));
    const monthLeads = leads.filter((l) => l.enquiryDate.startsWith(monthPrefix));

    await exportMultiSheetExcel(
      [
        buildActivitiesSheet(monthActs),
        buildSocialSheet(monthSoc),
        buildAdsSheet(adCampaigns),
        buildCalendarSheet(monthCal),
        buildLeadsSheet(monthLeads),
      ],
      `Complete_Monthly_Report_${monthPrefix}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  function handleExportPdf() {
    exportTableToPdf({
      title: currentLabel,
      subtitle: `Period: ${fromDate} to ${toDate} | Records: ${reportDataset.rows.length}`,
      dealershipName: profile?.dealershipName || 'Mahindra Dealership',
      headers: reportDataset.headers,
      rows: reportDataset.rows.map((r) => r.cells),
      fileName: `${currentLabel.replace(/\s+/g, '_')}_${today}.pdf`,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.reports.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.reports.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCompleteMonthly}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap no-print"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{t.reports.downloadCompleteMonthly}</span>
        </button>
      </div>

      {/* Report Selector & Toolbar */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 no-print">
        <div className="flex flex-wrap gap-1.5">
          {REPORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedReport(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedReport === opt.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.search}
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-48"
              />
            </div>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular"
            />
            <span className="text-xs text-slate-400">→</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportSingleExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>{t.common.exportExcel}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-4 h-4 text-red-600" />
              <span>{t.common.exportPdf}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Printer className="w-4 h-4" />
              <span>{t.common.print}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Report Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold">{currentLabel}</h3>
          <span className="text-xs font-mono-tabular text-slate-500">
            {reportDataset.rows.length} rows
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {reportDataset.headers.map((h) => (
                  <th key={h} className="py-3 px-4 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {reportDataset.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={reportDataset.headers.length}
                    className="py-10 text-center text-sm text-slate-400"
                  >
                    {t.common.noRecords}
                  </td>
                </tr>
              ) : (
                reportDataset.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {row.cells.map((cell, idx) => (
                      <td key={idx} className="py-3 px-4">
                        {reportDataset.kind === 'activities' && idx === 5 ? (
                          <select
                            value={String(cell)}
                            onChange={(e) => updateActivity(row.id, { status: e.target.value })}
                            className="border border-slate-200 dark:border-slate-700 rounded px-2 py-0.5 bg-transparent text-xs"
                          >
                            {['Pending', 'In Progress', 'Completed', 'On Hold'].map((st) => (
                              <option key={st} value={st} className="text-slate-900 bg-white">
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{cell}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
