import { useMemo, useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ContentCalendarItem } from '../types';
import { getMonthPrefix, getTodayIso } from '../utils/defaults';
import { buildCalendarSheet, exportSingleSheetExcel } from '../utils/exportExcel';

type ViewMode = 'calendar' | 'list' | 'table';
const CREATIVE_TYPES = ['Static Post', 'Carousel', 'Reel', 'Short Video', 'Story', 'Infographic', 'Video Ad'];
const CAL_STATUSES = ['Idea', 'In Production', 'Ready', 'Scheduled', 'Published'];

export function ContentCalendarView() {
  const {
    t,
    profile,
    config,
    calendarItems,
    addCalendarItem,
    updateCalendarItem,
    deleteCalendarItem,
  } = useApp();

  const today = getTodayIso();
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [monthCursor, setMonthCursor] = useState(() => {
    const [y, m] = getMonthPrefix(today).split('-').map(Number);
    return { year: y, month: m }; // 1-indexed month
  });
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'PV' | 'EV' | 'CV'>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContentCalendarItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: today,
    category: 'PV',
    vehicleModel: config.vehicleModels[0]?.name || '',
    topic: '',
    creativeType: 'Reel',
    caption: '',
    platform: config.platforms[0] || 'Instagram',
    status: 'Idea',
    publishingTime: '11:00',
    remarks: '',
  });

  const monthStr = `${monthCursor.year}-${String(monthCursor.month).padStart(2, '0')}`;
  const monthLabel = new Date(monthCursor.year, monthCursor.month - 1, 1).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' }
  );

  const filtered = useMemo(() => {
    return calendarItems.filter((item) => {
      if (segmentFilter !== 'all' && item.category !== segmentFilter) return false;
      if (viewMode === 'calendar' && !item.date.startsWith(monthStr)) return false;
      return true;
    });
  }, [calendarItems, segmentFilter, viewMode, monthStr]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(monthCursor.year, monthCursor.month - 1, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(monthCursor.year, monthCursor.month, 0).getDate();
    const cells: { dateIso: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateIso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateIso: `${monthStr}-${String(d).padStart(2, '0')}`,
        dayNum: d,
      });
    }
    return cells;
  }, [monthCursor, monthStr]);

  function shiftMonth(delta: number) {
    const dt = new Date(monthCursor.year, monthCursor.month - 1 + delta, 1);
    setMonthCursor({ year: dt.getFullYear(), month: dt.getMonth() + 1 });
  }

  function openNew(dateOverride?: string) {
    setEditing(null);
    setForm({
      date: dateOverride || today,
      category: segmentFilter === 'all' ? 'PV' : segmentFilter,
      vehicleModel: config.vehicleModels[0]?.name || '',
      topic: '',
      creativeType: 'Reel',
      caption: '',
      platform: config.platforms[0] || 'Instagram',
      status: 'Idea',
      publishingTime: '11:00',
      remarks: '',
    });
    setModalOpen(true);
  }

  function openEdit(item: ContentCalendarItem) {
    setEditing(item);
    setForm({
      date: item.date,
      category: item.category,
      vehicleModel: item.vehicleModel || '',
      topic: item.topic,
      creativeType: item.creativeType,
      caption: item.caption || '',
      platform: item.platform,
      status: item.status,
      publishingTime: item.publishingTime || '11:00',
      remarks: item.remarks || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.topic.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateCalendarItem(editing.id, form);
      } else {
        await addCalendarItem({ ...form, isDemo: false });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDropOnDate(dateIso: string) {
    if (!draggedId) return;
    await updateCalendarItem(draggedId, { date: dateIso });
    setDraggedId(null);
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      buildCalendarSheet(filtered),
      `Content_Calendar_${monthStr}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.calendar.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.calendar.dragHint}</p>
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
            onClick={() => openNew()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.calendar.addTitle}</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold min-w-[140px] text-center">{monthLabel}</span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['all', 'PV', 'EV', 'CV'] as const).map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSegmentFilter(seg)}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  segmentFilter === seg
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {seg === 'all' ? t.common.all : seg}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['calendar', 'list', 'table'] as ViewMode[]).map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => setViewMode(vm)}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  viewMode === vm
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {vm === 'calendar'
                  ? t.calendar.calendarView
                  : vm === 'list'
                  ? t.calendar.listView
                  : t.calendar.tableView}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-500">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-2.5 px-3 text-center">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
              {calendarCells.map((cell, idx) => {
                const dayItems = cell.dateIso
                  ? filtered.filter((item) => item.date === cell.dateIso)
                  : [];
                const isToday = cell.dateIso === today;
                return (
                  <div
                    key={idx}
                    onDragOver={(e) => {
                      if (cell.dateIso) e.preventDefault();
                    }}
                    onDrop={() => {
                      if (cell.dateIso) handleDropOnDate(cell.dateIso);
                    }}
                    className={`min-h-[120px] p-2 space-y-1.5 ${
                      !cell.dateIso ? 'bg-slate-50/70 dark:bg-slate-950/40' : ''
                    }`}
                  >
                    {cell.dayNum && cell.dateIso && (
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-mono-tabular font-semibold ${
                            isToday ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                        <button
                          type="button"
                          onClick={() => openNew(cell.dateIso!)}
                          className="text-slate-400 hover:text-red-600 p-0.5 rounded"
                          title={t.calendar.addTitle}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedId(item.id)}
                        onClick={() => openEdit(item)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-red-400 cursor-pointer space-y-0.5"
                      >
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {item.topic}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {[item.category, item.vehicleModel, item.platform].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full p-10 text-center text-sm text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              {t.common.noRecords}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono-tabular">
                    {item.date} · {item.publishingTime || '—'}
                  </span>
                  <span className="font-semibold text-red-600 dark:text-red-400">{item.category}</span>
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">{item.topic}</div>
                <div className="text-xs text-slate-500">
                  {[item.vehicleModel, item.creativeType, item.platform, item.status]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                {item.caption && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{item.caption}</p>
                )}
                <div className="flex justify-end gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.common.confirmDelete)) deleteCalendarItem(item.id);
                    }}
                    className="p-1.5 text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">{t.common.date}</th>
                  <th className="py-3 px-4">{t.common.category}</th>
                  <th className="py-3 px-4">{t.common.vehicleModel}</th>
                  <th className="py-3 px-4">{t.calendar.topic}</th>
                  <th className="py-3 px-4">{t.calendar.creativeType}</th>
                  <th className="py-3 px-4">{t.common.platform}</th>
                  <th className="py-3 px-4">{t.common.status}</th>
                  <th className="py-3 px-4 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                      {item.date} {item.publishingTime}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">{item.category}</td>
                    <td className="py-3 px-4 text-xs">{item.vehicleModel || '—'}</td>
                    <td className="py-3 px-4 text-xs font-medium">{item.topic}</td>
                    <td className="py-3 px-4 text-xs">{item.creativeType}</td>
                    <td className="py-3 px-4 text-xs">{item.platform}</td>
                    <td className="py-3 px-4 text-xs">{item.status}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(t.common.confirmDelete)) deleteCalendarItem(item.id);
                        }}
                        className="p-1.5 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editing ? t.common.edit : t.calendar.addTitle}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.date} *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.calendar.publishingTime}</label>
                  <input
                    type="time"
                    value={form.publishingTime}
                    onChange={(e) => setForm({ ...form, publishingTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Segment</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="PV">Passenger Vehicles (PV)</option>
                    <option value="EV">Electric Vehicles (EV)</option>
                    <option value="CV">Commercial Vehicles (CV)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t.calendar.topic} *</label>
                <input
                  type="text"
                  required
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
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
                  <label className="block text-xs font-medium mb-1">{t.calendar.creativeType}</label>
                  <select
                    value={form.creativeType}
                    onChange={(e) => setForm({ ...form, creativeType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {CREATIVE_TYPES.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.platform}</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {config.platforms.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t.social.caption}</label>
                <textarea
                  rows={3}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.status}</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {CAL_STATUSES.map((s) => (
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
