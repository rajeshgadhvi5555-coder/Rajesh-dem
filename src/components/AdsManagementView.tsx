import { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, FileSpreadsheet, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AdCampaign } from '../types';
import { formatINR, formatNumber, getTodayIso } from '../utils/defaults';
import { buildAdsSheet, exportSingleSheetExcel } from '../utils/exportExcel';

const AD_PLATFORMS = ['Meta Ads', 'Google Ads'];
const AD_OBJECTIVES = [
  'Lead Generation',
  'WhatsApp Enquiries',
  'Showroom Visit',
  'Brand Awareness',
  'Traffic',
  'Video Views',
];
const AD_STATUSES = ['Active', 'Paused', 'Completed', 'Draft'];

export function AdsManagementView() {
  const { t, profile, config, adCampaigns, addAdCampaign, updateAdCampaign, deleteAdCampaign } =
    useApp();

  const today = getTodayIso();
  const [platformTab, setPlatformTab] = useState<'all' | 'Meta Ads' | 'Google Ads'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdCampaign | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    campaignName: '',
    platform: 'Meta Ads',
    objective: 'Lead Generation',
    vehicleModel: config.vehicleModels[0]?.name || '',
    targetLocation: profile?.dealershipCity || '',
    dailyBudget: 1000,
    totalBudget: 30000,
    startDate: today,
    endDate: today,
    amountSpent: 0,
    reach: 0,
    impressions: 0,
    clicks: 0,
    whatsappEnquiries: 0,
    leads: 0,
    status: 'Active',
    remarks: '',
    syncSource: 'manual',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return adCampaigns.filter((c) => {
      if (platformTab !== 'all' && c.platform !== platformTab) return false;
      if (q) {
        const hay = `${c.campaignName} ${c.vehicleModel} ${c.targetLocation} ${c.objective}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [adCampaigns, platformTab, search]);

  const summary = useMemo(() => {
    const totalBudget = filtered.reduce((s, c) => s + (c.totalBudget || 0), 0);
    const totalSpent = filtered.reduce((s, c) => s + (c.amountSpent || 0), 0);
    const totalLeads = filtered.reduce((s, c) => s + (c.leads || 0), 0);
    const totalWa = filtered.reduce((s, c) => s + (c.whatsappEnquiries || 0), 0);
    const totalClicks = filtered.reduce((s, c) => s + (c.clicks || 0), 0);
    const totalImp = filtered.reduce((s, c) => s + (c.impressions || 0), 0);
    return {
      totalBudget,
      totalSpent,
      remaining: Math.max(0, totalBudget - totalSpent),
      totalLeads,
      totalWa,
      avgCpl: totalLeads > 0 ? Math.round(totalSpent / totalLeads) : 0,
      ctr: totalImp > 0 ? ((totalClicks / totalImp) * 100).toFixed(2) : '0.00',
    };
  }, [filtered]);

  function openNew() {
    setEditing(null);
    setForm({
      campaignName: '',
      platform: platformTab === 'all' ? 'Meta Ads' : platformTab,
      objective: 'Lead Generation',
      vehicleModel: config.vehicleModels[0]?.name || '',
      targetLocation: profile?.dealershipCity || '',
      dailyBudget: 1000,
      totalBudget: 30000,
      startDate: today,
      endDate: today,
      amountSpent: 0,
      reach: 0,
      impressions: 0,
      clicks: 0,
      whatsappEnquiries: 0,
      leads: 0,
      status: 'Active',
      remarks: '',
      syncSource: 'manual',
    });
    setModalOpen(true);
  }

  function openEdit(c: AdCampaign) {
    setEditing(c);
    setForm({
      campaignName: c.campaignName,
      platform: c.platform,
      objective: c.objective || 'Lead Generation',
      vehicleModel: c.vehicleModel || '',
      targetLocation: c.targetLocation || '',
      dailyBudget: c.dailyBudget || 0,
      totalBudget: c.totalBudget || 0,
      startDate: c.startDate || today,
      endDate: c.endDate || today,
      amountSpent: c.amountSpent || 0,
      reach: c.reach || 0,
      impressions: c.impressions || 0,
      clicks: c.clicks || 0,
      whatsappEnquiries: c.whatsappEnquiries || 0,
      leads: c.leads || 0,
      status: c.status,
      remarks: c.remarks || '',
      syncSource: c.syncSource || 'manual',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.campaignName.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateAdCampaign(editing.id, form);
      } else {
        await addAdCampaign({ ...form, isDemo: false });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      buildAdsSheet(filtered),
      `Ad_Campaigns_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.ads.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Auto-calculated CPL, Remaining Budget & CTR from saved campaign data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{t.common.exportExcel}</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.ads.addTitle}</span>
          </button>
        </div>
      </div>

      {/* API Sync Readiness Notice */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-slate-900 dark:text-white">{t.ads.apiStatusTitle}</div>
          <p className="text-slate-500 dark:text-slate-400">{t.ads.apiStatusDesc}</p>
        </div>
      </div>

      {/* Auto-calculated KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.totalBudget}</div>
          <div className="text-lg font-bold font-mono-tabular mt-1">{formatINR(summary.totalBudget)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.amountSpent}</div>
          <div className="text-lg font-bold font-mono-tabular mt-1">{formatINR(summary.totalSpent)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.remainingBudget}</div>
          <div className="text-lg font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(summary.remaining)}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.leads}</div>
          <div className="text-lg font-bold font-mono-tabular mt-1">{formatNumber(summary.totalLeads)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.cpl}</div>
          <div className="text-lg font-bold font-mono-tabular text-red-600 dark:text-red-400 mt-1">
            {formatINR(summary.avgCpl)}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{t.ads.whatsappEnquiries}</div>
          <div className="text-lg font-bold font-mono-tabular mt-1">{formatNumber(summary.totalWa)}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['all', 'Meta Ads', 'Google Ads'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPlatformTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                platformTab === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab === 'all' ? t.common.all : tab}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-56"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">{t.ads.campaignName}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.platform} / Model</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.status}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.totalBudget}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.amountSpent}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.remainingBudget}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.clicks}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">WA</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.leads}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.ads.cpl}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-sm text-slate-400">
                    {t.common.noRecords}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const remaining = Math.max(0, (c.totalBudget || 0) - (c.amountSpent || 0));
                  const cpl = c.leads > 0 ? Math.round((c.amountSpent || 0) / c.leads) : 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900 dark:text-white">{c.campaignName}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {[c.objective, c.targetLocation, c.isDemo ? t.common.demoDataBadge : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <div className="font-medium">{c.platform}</div>
                        <div className="text-slate-500">{c.vehicleModel || '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <select
                          value={c.status}
                          onChange={(e) => updateAdCampaign(c.id, { status: e.target.value })}
                          className="text-xs font-medium bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1"
                        >
                          {AD_STATUSES.map((s) => (
                            <option key={s} value={s} className="text-slate-900 bg-white">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs whitespace-nowrap">
                        {formatINR(c.totalBudget)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs whitespace-nowrap">
                        {formatINR(c.amountSpent)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatINR(remaining)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                        {formatNumber(c.clicks)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                        {formatNumber(c.whatsappEnquiries)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs font-semibold">
                        {formatNumber(c.leads)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-red-600 dark:text-red-400 whitespace-nowrap">
                        {formatINR(cpl)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t.common.confirmDelete)) deleteAdCampaign(c.id);
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editing ? t.common.edit : t.ads.addTitle}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.campaignName} *</label>
                  <input
                    type="text"
                    required
                    value={form.campaignName}
                    onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.platform}</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {AD_PLATFORMS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.objective}</label>
                  <select
                    value={form.objective}
                    onChange={(e) => setForm({ ...form, objective: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {AD_OBJECTIVES.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.vehicleModel}</label>
                  <select
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">All Models</option>
                    {config.vehicleModels.map((m) => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.targetLocation}</label>
                  <input
                    type="text"
                    value={form.targetLocation}
                    onChange={(e) => setForm({ ...form, targetLocation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.dailyBudget}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.dailyBudget}
                    onChange={(e) => setForm({ ...form, dailyBudget: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.totalBudget}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.totalBudget}
                    onChange={(e) => setForm({ ...form, totalBudget: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.startDate}</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.endDate}</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.amountSpent}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.amountSpent}
                    onChange={(e) => setForm({ ...form, amountSpent: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.reach}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.reach}
                    onChange={(e) => setForm({ ...form, reach: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.impressions}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.impressions}
                    onChange={(e) => setForm({ ...form, impressions: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.clicks}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.clicks}
                    onChange={(e) => setForm({ ...form, clicks: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.whatsappEnquiries}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.whatsappEnquiries}
                    onChange={(e) =>
                      setForm({ ...form, whatsappEnquiries: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.ads.leads}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.leads}
                    onChange={(e) => setForm({ ...form, leads: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.status}</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {AD_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.remarks}</label>
                  <input
                    type="text"
                    value={form.remarks}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                >
                  {saving ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
