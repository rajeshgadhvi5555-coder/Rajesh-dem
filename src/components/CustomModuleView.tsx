import { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, FileSpreadsheet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CustomModuleDef, CustomModuleRecord } from '../types';
import { getTodayIso } from '../utils/defaults';
import { exportSingleSheetExcel } from '../utils/exportExcel';

export function CustomModuleView({ moduleDef }: { moduleDef: CustomModuleDef }) {
  const { t, profile, customRecords, addCustomRecord, updateCustomRecord, deleteCustomRecord } =
    useApp();
  const today = getTodayIso();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomModuleRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    recordDate: today,
    title: '',
    status: 'Pending',
    remarks: '',
    fields: {} as Record<string, string>,
  });

  const records = useMemo(
    () => customRecords.filter((r) => r.moduleId === moduleDef.id),
    [customRecords, moduleDef.id]
  );

  function openNew() {
    setEditing(null);
    setForm({
      recordDate: today,
      title: '',
      status: 'Pending',
      remarks: '',
      fields: {},
    });
    setModalOpen(true);
  }

  function openEdit(rec: CustomModuleRecord) {
    setEditing(rec);
    setForm({
      recordDate: rec.recordDate,
      title: rec.title,
      status: rec.status,
      remarks: rec.remarks || '',
      fields: rec.fields || {},
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateCustomRecord(editing.id, form);
      } else {
        await addCustomRecord({
          moduleId: moduleDef.id,
          ...form,
          isDemo: false,
        });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      {
        name: moduleDef.name,
        title: `${moduleDef.name} Report`,
        columns: [
          { header: 'Date', key: 'recordDate', width: 14 },
          { header: 'Title', key: 'title', width: 28 },
          { header: 'Status', key: 'status', width: 14 },
          ...moduleDef.fields.map((f) => ({ header: f.label, key: f.key, width: 18 })),
          { header: 'Remarks', key: 'remarks', width: 26 },
        ],
        rows: records.map((r) => ({
          recordDate: r.recordDate,
          title: r.title,
          status: r.status,
          ...r.fields,
          remarks: r.remarks || '',
        })),
      },
      `${moduleDef.name.replace(/\s+/g, '_')}_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{moduleDef.name}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {records.length} {t.common.total}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{t.common.exportExcel}</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{t.common.add}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">{t.common.date}</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">{t.common.status}</th>
                {moduleDef.fields.map((f) => (
                  <th key={f.key} className="py-3 px-4">
                    {f.label}
                  </th>
                ))}
                <th className="py-3 px-4">{t.common.remarks}</th>
                <th className="py-3 px-4 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={5 + moduleDef.fields.length} className="py-10 text-center text-slate-400">
                    {t.common.noRecords}
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-tabular text-xs">{rec.recordDate}</td>
                    <td className="py-3 px-4 font-medium">{rec.title}</td>
                    <td className="py-3 px-4 text-xs">{rec.status}</td>
                    {moduleDef.fields.map((f) => (
                      <td key={f.key} className="py-3 px-4 text-xs">
                        {rec.fields?.[f.key] || '—'}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-xs text-slate-500">{rec.remarks || '—'}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(rec)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(t.common.confirmDelete)) deleteCustomRecord(rec.id);
                        }}
                        className="p-1.5 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editing ? t.common.edit : `${t.common.add} — ${moduleDef.name}`}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.date}</label>
                  <input
                    type="date"
                    required
                    value={form.recordDate}
                    onChange={(e) => setForm({ ...form, recordDate: e.target.value })}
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
                    {['Pending', 'In Progress', 'Completed', 'On Hold'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              {moduleDef.fields.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium mb-1">{f.label}</label>
                  <input
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                    value={form.fields[f.key] || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        fields: { ...form.fields, [f.key]: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              ))}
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
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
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
