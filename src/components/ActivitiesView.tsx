import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Copy,
  FileSpreadsheet,
  X,
  Paperclip,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DailyActivity, PriorityLevel } from '../types';
import { getMonthPrefix, getTodayIso, getWeekBounds } from '../utils/defaults';
import { buildActivitiesSheet, exportSingleSheetExcel } from '../utils/exportExcel';

type PeriodView = 'all' | 'daily' | 'weekly' | 'monthly';

export function ActivitiesView() {
  const {
    t,
    profile,
    config,
    activities,
    addActivity,
    updateActivity,
    deleteActivity,
    updateWorkspaceConfig,
  } = useApp();

  const today = getTodayIso();
  const [period, setPeriod] = useState<PeriodView>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DailyActivity | null>(null);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [saving, setSaving] = useState(false);

  const customFields = config.customFields['activities'] || [];

  const [form, setForm] = useState<{
    activityDate: string;
    activityName: string;
    department: string;
    vehicleModel: string;
    category: string;
    description: string;
    assignedPerson: string;
    startTime: string;
    endTime: string;
    status: string;
    priority: PriorityLevel;
    remarks: string;
    attachmentName: string;
    attachmentUrl: string;
    customValues: Record<string, string>;
  }>({
    activityDate: today,
    activityName: '',
    department: config.departments[0] || 'PV',
    vehicleModel: config.vehicleModels[0]?.name || '',
    category: config.activityCategories[0] || 'Social Media',
    description: '',
    assignedPerson: profile?.displayName || '',
    startTime: '10:00',
    endTime: '11:00',
    status: config.taskStatuses[0] || 'Pending',
    priority: 'Medium',
    remarks: '',
    attachmentName: '',
    attachmentUrl: '',
    customValues: {},
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const { start, end } = getWeekBounds(today);
    const monthPrefix = getMonthPrefix(today);

    return activities.filter((a) => {
      if (period === 'daily' && a.activityDate !== today) return false;
      if (period === 'weekly' && (a.activityDate < start || a.activityDate > end)) return false;
      if (period === 'monthly' && !a.activityDate.startsWith(monthPrefix)) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (deptFilter !== 'all' && a.department !== deptFilter) return false;
      if (q) {
        const hay = `${a.activityName} ${a.vehicleModel} ${a.category} ${a.description} ${a.assignedPerson} ${a.remarks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, period, statusFilter, deptFilter, search, today]);

  function openNewModal() {
    setEditing(null);
    setForm({
      activityDate: today,
      activityName: '',
      department: config.departments[0] || 'PV',
      vehicleModel: config.vehicleModels[0]?.name || '',
      category: config.activityCategories[0] || 'Social Media',
      description: '',
      assignedPerson: profile?.displayName || '',
      startTime: '10:00',
      endTime: '11:00',
      status: config.taskStatuses[0] || 'Pending',
      priority: 'Medium',
      remarks: '',
      attachmentName: '',
      attachmentUrl: '',
      customValues: {},
    });
    setModalOpen(true);
  }

  function openEditModal(item: DailyActivity) {
    setEditing(item);
    setForm({
      activityDate: item.activityDate,
      activityName: item.activityName,
      department: item.department,
      vehicleModel: item.vehicleModel || '',
      category: item.category,
      description: item.description || '',
      assignedPerson: item.assignedPerson || '',
      startTime: item.startTime || '',
      endTime: item.endTime || '',
      status: item.status,
      priority: item.priority || 'Medium',
      remarks: item.remarks || '',
      attachmentName: item.attachmentName || '',
      attachmentUrl: item.attachmentUrl || '',
      customValues: item.customValues || {},
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.activityName.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateActivity(editing.id, form);
      } else {
        await addActivity({ ...form, isDemo: false });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(item: DailyActivity) {
    await addActivity({
      activityDate: today,
      activityName: `${item.activityName} (Copy)`,
      department: item.department,
      vehicleModel: item.vehicleModel,
      category: item.category,
      description: item.description,
      assignedPerson: item.assignedPerson,
      startTime: item.startTime,
      endTime: item.endTime,
      status: 'Pending',
      priority: item.priority,
      remarks: item.remarks,
      attachmentName: item.attachmentName,
      attachmentUrl: item.attachmentUrl,
      customValues: item.customValues,
      isDemo: false,
    });
  }

  async function handleAddCustomCategory() {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (!config.activityCategories.includes(trimmed)) {
      await updateWorkspaceConfig({
        activityCategories: [...config.activityCategories, trimmed],
      });
    }
    setForm((f) => ({ ...f, category: trimmed }));
    setNewCategoryInput('');
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      buildActivitiesSheet(filtered),
      `Daily_Activities_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  function statusColorClass(status: string): string {
    if (status === 'Completed') return 'text-emerald-600 dark:text-emerald-400';
    if (status === 'In Progress') return 'text-blue-600 dark:text-blue-400';
    if (status === 'On Hold') return 'text-amber-600 dark:text-amber-400';
    return 'text-slate-700 dark:text-slate-300';
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.activities.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} {t.common.total}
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
            onClick={openNewModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.activities.addTitle}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(['all', 'daily', 'weekly', 'monthly'] as PeriodView[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === p
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p === 'all'
                ? t.common.all
                : p === 'daily'
                ? t.activities.dailyView
                : p === 'weekly'
                ? t.activities.weeklyView
                : t.activities.monthlyView}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-48 sm:w-56"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">{t.common.department}: {t.common.all}</option>
            {config.departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">{t.common.status}: {t.common.all}</option>
            {config.taskStatuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 whitespace-nowrap">{t.common.date}</th>
                <th className="py-3 px-4">{t.activities.activityName}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.department} / {t.common.vehicleModel}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.category}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.activities.priority}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.status}</th>
                <th className="py-3 px-4">{t.common.remarks}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-400">
                    {t.common.noRecords}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isOverdue = item.activityDate < today && item.status !== 'Completed';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                        <div>{item.activityDate}</div>
                        {(item.startTime || item.endTime) && (
                          <div className="text-slate-400">
                            {item.startTime}–{item.endTime}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.activityName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {[item.assignedPerson, item.isDemo ? t.common.demoDataBadge : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                        {item.attachmentName && (
                          <div className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                            <Paperclip className="w-3 h-3" />
                            <span>{item.attachmentName}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.department}
                        </span>
                        {item.vehicleModel && (
                          <span className="text-slate-500 dark:text-slate-400">
                            {' '}· {item.vehicleModel}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.priority === 'Urgent' || item.priority === 'High'
                              ? 'font-semibold text-red-600 dark:text-red-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={item.status}
                          onChange={(e) => updateActivity(item.id, { status: e.target.value })}
                          className={`text-xs font-semibold bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 ${statusColorClass(
                            item.status
                          )}`}
                        >
                          {config.taskStatuses.map((s) => (
                            <option key={s} value={s} className="text-slate-900 bg-white">
                              {s}
                            </option>
                          ))}
                        </select>
                        {isOverdue && (
                          <div className="text-[11px] font-medium text-red-600 dark:text-red-400 mt-0.5">
                            Overdue
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                        {item.remarks || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            title={t.common.edit}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            title={t.common.duplicate}
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t.common.confirmDelete)) {
                                deleteActivity(item.id);
                              }
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title={t.common.delete}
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {editing ? t.activities.editTitle : t.activities.addTitle}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.activityDate} *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.activityDate}
                    onChange={(e) => setForm({ ...form, activityDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.department} *
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {config.departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.activities.activityName} *
                </label>
                <input
                  type="text"
                  required
                  value={form.activityName}
                  onChange={(e) => setForm({ ...form, activityName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.vehicleModel}
                  </label>
                  <select
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">All / General</option>
                    {config.vehicleModels.map((m) => (
                      <option key={m.id} value={m.name}>{m.name} ({m.category})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.category}
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {config.activityCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div className="flex gap-1.5 mt-1.5">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder={t.activities.addCategoryPrompt}
                      className="flex-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCategory}
                      className="px-2.5 py-1 rounded-md bg-slate-800 dark:bg-slate-700 text-white text-xs font-medium whitespace-nowrap"
                    >
                      + {t.common.add}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.activities.description}
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.assignedPerson}
                  </label>
                  <input
                    type="text"
                    value={form.assignedPerson}
                    onChange={(e) => setForm({ ...form, assignedPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.startTime}
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.endTime}
                  </label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.status}
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {config.taskStatuses.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.priority}
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {(['Low', 'Medium', 'High', 'Urgent'] as PriorityLevel[]).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.attachment} (Name)
                  </label>
                  <input
                    type="text"
                    value={form.attachmentName}
                    onChange={(e) => setForm({ ...form, attachmentName: e.target.value })}
                    placeholder="e.g. xuv3xo_banner.png"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.activities.attachment} (URL)
                  </label>
                  <input
                    type="text"
                    value={form.attachmentUrl}
                    onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.common.remarks}
                </label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {customFields.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {customFields.map((cf) => (
                    <div key={cf.key}>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {cf.label}
                      </label>
                      <input
                        type={cf.type === 'number' ? 'number' : cf.type === 'date' ? 'date' : 'text'}
                        value={form.customValues[cf.key] || ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            customValues: { ...form.customValues, [cf.key]: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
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
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold"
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
