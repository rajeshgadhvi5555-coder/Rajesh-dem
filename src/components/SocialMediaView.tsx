import { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Copy, FileSpreadsheet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SocialPost } from '../types';
import { formatNumber, getTodayIso } from '../utils/defaults';
import { buildSocialSheet, exportSingleSheetExcel } from '../utils/exportExcel';

const SOCIAL_STAGES = [
  'Post Planning',
  'Post Designing',
  'Caption Writing',
  'Creative Approval',
  'Post Publishing',
  'Reels Creation',
  'Video Editing',
  'Story Publishing',
  'WhatsApp Status Sharing',
  'Campaign Content',
];

const SOCIAL_STATUSES = ['Planned', 'Designing', 'Approval Pending', 'Scheduled', 'Published', 'On Hold'];

export function SocialMediaView() {
  const { t, profile, config, socialPosts, addSocialPost, updateSocialPost, deleteSocialPost } =
    useApp();

  const today = getTodayIso();
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SocialPost | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: today,
    platform: config.platforms[0] || 'Instagram',
    vehicleModel: config.vehicleModels[0]?.name || '',
    contentType: SOCIAL_STAGES[0],
    caption: '',
    creativeAttachment: '',
    plannedDate: today,
    publishedDate: '',
    status: 'Planned',
    reach: 0,
    engagement: 0,
    views: 0,
    remarks: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return socialPosts.filter((p) => {
      if (platformFilter !== 'all' && p.platform !== platformFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.platform} ${p.vehicleModel} ${p.contentType} ${p.caption} ${p.remarks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [socialPosts, platformFilter, statusFilter, search]);

  const totals = useMemo(() => {
    return {
      published: filtered.filter((p) => p.status === 'Published').length,
      reach: filtered.reduce((s, p) => s + (p.reach || 0), 0),
      engagement: filtered.reduce((s, p) => s + (p.engagement || 0), 0),
      views: filtered.reduce((s, p) => s + (p.views || 0), 0),
    };
  }, [filtered]);

  function openNew() {
    setEditing(null);
    setForm({
      date: today,
      platform: config.platforms[0] || 'Instagram',
      vehicleModel: config.vehicleModels[0]?.name || '',
      contentType: SOCIAL_STAGES[0],
      caption: '',
      creativeAttachment: '',
      plannedDate: today,
      publishedDate: '',
      status: 'Planned',
      reach: 0,
      engagement: 0,
      views: 0,
      remarks: '',
    });
    setModalOpen(true);
  }

  function openEdit(post: SocialPost) {
    setEditing(post);
    setForm({
      date: post.date,
      platform: post.platform,
      vehicleModel: post.vehicleModel || '',
      contentType: post.contentType,
      caption: post.caption || '',
      creativeAttachment: post.creativeAttachment || '',
      plannedDate: post.plannedDate || '',
      publishedDate: post.publishedDate || '',
      status: post.status,
      reach: post.reach || 0,
      engagement: post.engagement || 0,
      views: post.views || 0,
      remarks: post.remarks || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateSocialPost(editing.id, form);
      } else {
        await addSocialPost({ ...form, isDemo: false });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(p: SocialPost) {
    await addSocialPost({
      date: today,
      platform: p.platform,
      vehicleModel: p.vehicleModel,
      contentType: p.contentType,
      caption: p.caption,
      creativeAttachment: p.creativeAttachment,
      plannedDate: today,
      publishedDate: '',
      status: 'Planned',
      reach: 0,
      engagement: 0,
      views: 0,
      remarks: p.remarks,
      isDemo: false,
    });
  }

  async function handleExportExcel() {
    await exportSingleSheetExcel(
      buildSocialSheet(filtered),
      `Social_Media_${today}.xlsx`,
      profile?.dealershipName || 'Mahindra Dealership'
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.social.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {config.platforms.join(' · ')}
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
            <span>{t.social.addTitle}</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Published Posts</div>
          <div className="text-xl font-bold font-mono-tabular mt-1">{formatNumber(totals.published)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.social.reach}</div>
          <div className="text-xl font-bold font-mono-tabular mt-1">{formatNumber(totals.reach)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.social.engagement}</div>
          <div className="text-xl font-bold font-mono-tabular mt-1">{formatNumber(totals.engagement)}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.social.views}</div>
          <div className="text-xl font-bold font-mono-tabular mt-1">{formatNumber(totals.views)}</div>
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
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="all">{t.common.platform}: {t.common.all}</option>
          {config.platforms.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="all">{t.common.status}: {t.common.all}</option>
          {SOCIAL_STATUSES.map((s) => (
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
                <th className="py-3 px-4 whitespace-nowrap">{t.common.date}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.platform} / Model</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.social.contentType}</th>
                <th className="py-3 px-4">{t.social.caption}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.common.status}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.social.reach}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.social.engagement}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.social.views}</th>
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
                filtered.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                      {post.date}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <div className="font-semibold text-slate-900 dark:text-white">{post.platform}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {[post.vehicleModel, post.isDemo ? t.common.demoDataBadge : null].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{post.contentType}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {post.caption || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={post.status}
                        onChange={(e) => updateSocialPost(post.id, { status: e.target.value })}
                        className="text-xs font-medium bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1"
                      >
                        {SOCIAL_STATUSES.map((s) => (
                          <option key={s} value={s} className="text-slate-900 bg-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                      {formatNumber(post.reach)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                      {formatNumber(post.engagement)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                      {formatNumber(post.views)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(post)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(t.common.confirmDelete)) deleteSocialPost(post.id);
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
                {editing ? t.common.edit : t.social.addTitle}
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
                  <label className="block text-xs font-medium mb-1">{t.common.platform} *</label>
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.contentType}</label>
                  <select
                    value={form.contentType}
                    onChange={(e) => setForm({ ...form, contentType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {SOCIAL_STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.common.status}</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {SOCIAL_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.creativeAttachment}</label>
                  <input
                    type="text"
                    value={form.creativeAttachment}
                    onChange={(e) => setForm({ ...form, creativeAttachment: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.plannedDate}</label>
                  <input
                    type="date"
                    value={form.plannedDate}
                    onChange={(e) => setForm({ ...form, plannedDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.publishedDate}</label>
                  <input
                    type="date"
                    value={form.publishedDate}
                    onChange={(e) => setForm({ ...form, publishedDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.reach}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.reach}
                    onChange={(e) => setForm({ ...form, reach: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.engagement}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.engagement}
                    onChange={(e) => setForm({ ...form, engagement: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t.social.views}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.views}
                    onChange={(e) => setForm({ ...form, views: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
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
