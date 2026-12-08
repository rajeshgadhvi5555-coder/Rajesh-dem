import { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, FileSpreadsheet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { LeadRecord } from '../types';
import { formatNumber, getTodayIso } from '../utils/defaults';
import { buildLeadsSheet, exportSingleSheetExcel } from '../utils/exportExcel';

const LEAD_SOURCES = [
  'Meta Ads',
  'Google Ads',
  'Instagram',
  'Facebook',
  'WhatsApp',
  'YouTube',
  'Website',
  'Showroom Walk-in',
  'Other',
];

export function LeadsView() {
  const { t, profile, config, leads, adCampaigns, addLead, updateLead, deleteLead } = useApp();

  const today = getTodayIso();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [breakdownTab, setBreakdownTab] = useState<'source' | 'model' | 'executive'>('source');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LeadRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    enquiryDate: today,
    customerName: '',
    contactNumber: '',
    vehicleModel: config.vehicleModels[0]?.name || '',
    leadSource: 'Meta Ads',
    campaignName: adCampaigns[0]?.campaignName || '',
    location: profile?.dealershipCity || '',
    executiveName: '',
    status: config.leadStatuses[0] || 'New',
    followUpDate: today,
    remarks: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && l.leadSource !== sourceFilter) return false;
      if (q) {
        const hay = `${l.customerName} ${l.contactNumber} ${l.vehicleModel} ${l.leadSource} ${l.executiveName} ${l.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, statusFilter, sourceFilter, search]);

  const breakdownRows = useMemo(() => {
    const map = new Map<string, { total: number; testDrive: number; booking: number; retail: number }>();
    filtered.forEach((l) => {
      const key =
        breakdownTab === 'source'
          ? l.leadSource || 'Unspecified'
          : breakdownTab === 'model'
          ? l.vehicleModel || 'Unspecified'
          : l.executiveName || 'Unassigned';
      const curr = map.get(key) || { total: 0, testDrive: 0, booking: 0, retail: 0 };
      curr.total += 1;
      if (l.status === 'Test Drive') curr.testDrive += 1;
      if (l.status === 'Booking') curr.booking += 1;
      if (l.status === 'Retail') curr.retail += 1;
      map.set(key, curr);
    });
    return Array.from(map.entries()).map(([label, stats]) => ({ label, ...stats }));
  }, [filtered, breakdownTab]);

  function openNew() {
    setEditing(null);
    setForm({
      enquiryDate: today,
      customerName: '',
      contactNumber: '',
      vehicleModel: config.vehicleModels[0]?.name || '',
      leadSource: 'Meta Ads',
      campaignName: adCampaigns[0]?.campaignName || '',
      location: profile?.dealershipCity || '',
      executiveName: '',
      status: config.leadStatuses[0] || 'New',
      followUpDate: today,
      remarks: '',
    });
    setModalOpen(true);
  }

  function openEdit(l: LeadRecord) {
    setEditing(l);
    setForm({
      enquiryDate: l.enquiryDate,
      customerName: l.customerName,
      contactNumber: l.contactNumber,
      vehicleModel: l.vehicleModel || '',
      leadSource: l.leadSource,
      campaignName: l.campaignName || '',
      location: l.location || '',
      executiveName: l.executiveName || '',
      status: l.status,
      followUpDate: l.followUpDate || '',
      remarks: l.remarks || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customerName.trim() || !form.contactNumber.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateLead(editing.id, form);
      } else {
        await addLead({ ...form, isDemo: false });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      buildLeadsSheet(filtered),
      `Leads_Enquiries_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.leads.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} {t.common.total}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap"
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
            <span>{t.leads.addTitle}</span>
          </button>
        </div>
      </div>

      {/* Breakdown Reports (Source / Model / Executive) */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setBreakdownTab('source')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                breakdownTab === 'source'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.leads.sourceReport}
            </button>
            <button
              type="button"
              onClick={() => setBreakdownTab('model')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                breakdownTab === 'model'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.leads.modelReport}
            </button>
            <button
              type="button"
              onClick={() => setBreakdownTab('executive')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                breakdownTab === 'executive'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.leads.executiveReport}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {breakdownRows.map((row) => (
            <div
              key={row.label}
              className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {row.label}
              </div>
              <div className="text-lg font-bold font-mono-tabular mt-0.5">{formatNumber(row.total)}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                TD: {row.testDrive} · Book: {row.booking} · Retail: {row.retail}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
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
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="all">{t.leads.leadSource}: {t.common.all}</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="all">{t.common.status}: {t.common.all}</option>
          {config.leadStatuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 whitespace-nowrap">{t.leads.enquiryDate}</th>
                <th className="py-3 px-4">{t.leads.customerName}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.vehicleModel}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.leads.leadSource}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.leads.executiveName}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.status}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.leads.followUpDate}</th>
                <th className="py-3 px-4">{t.common.remarks}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-slate-400">
                    {t.common.noRecords}
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                      {l.enquiryDate}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">{l.customerName}</div>
                      <div className="text-xs font-mono-tabular text-slate-500">
                        {l.contactNumber} {l.location ? `· ${l.location}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{l.vehicleModel || '—'}</td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-medium">{l.leadSource}</div>
                      {l.campaignName && (
                        <div className="text-slate-500 truncate max-w-[160px]">{l.campaignName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{l.executiveName || '—'}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={l.status}
                        onChange={(e) => updateLead(l.id, { status: e.target.value })}
                        className="text-xs font-semibold bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1"
                      >
                        {config.leadStatuses.map((s) => (
                          <option key={s} value={s} className="text-slate-900 bg-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                      {l.followUpDate || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {l.remarks || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(l)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(t.common.confirmDelete)) deleteLead(l.id);
                          }}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
                {editing ? t.common.edit : t.leads.addTitle}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.enquiryDate} *</label>
                  <input
                    type="date"
                    required
                    value={form.enquiryDate}
                    onChange={(e) => setForm({ ...form, enquiryDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.customerName} *</label>
                  <input
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.contactNumber} *</label>
                  <input
                    type="text"
                    required
                    value={form.contactNumber}
                    onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.vehicleModel}</label>
                  <select
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">General</option>
                    {config.vehicleModels.map((m) => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.leadSource}</label>
                  <select
                    value={form.leadSource}
                    onChange={(e) => setForm({ ...form, leadSource: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.campaignName}</label>
                  <input
                    type="text"
                    value={form.campaignName}
                    onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.location}</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.executiveName}</label>
                  <input
                    type="text"
                    value={form.executiveName}
                    onChange={(e) => setForm({ ...form, executiveName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.status}</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {config.leadStatuses.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.leads.followUpDate}</label>
                  <input
                    type="date"
                    value={form.followUpDate}
                    onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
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
