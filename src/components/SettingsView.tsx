import { useState } from 'react';
import { Plus, Trash2, Download, Upload, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppLanguage, AppTheme, CustomFieldDef, CustomModuleDef, VehicleModelItem } from '../types';
import { ALL_DASHBOARD_CARD_KEYS } from '../utils/defaults';

type SettingsTab = 'profile' | 'masters' | 'modules' | 'backup';

export function SettingsView() {
  const {
    t,
    profile,
    config,
    language,
    theme,
    setLanguage,
    setTheme,
    updateProfile,
    updateWorkspaceConfig,
    loadDemoData,
    clearDemoData,
    exportFullBackupJson,
    importFullBackupJson,
  } = useApp();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [toast, setToast] = useState('');

  // Profile form state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [roleTitle, setRoleTitle] = useState(profile?.roleTitle || 'Digital Marketing Manager');
  const [dealershipName, setDealershipName] = useState(profile?.dealershipName || '');
  const [dealershipCity, setDealershipCity] = useState(profile?.dealershipCity || '');
  const [reportHeader, setReportHeader] = useState(config.reportHeader || '');
  const [managerSignature, setManagerSignature] = useState(config.managerSignature || '');
  const [aiTone, setAiTone] = useState(config.aiTone || 'Executive & Actionable');

  // Masters add states
  const [newDept, setNewDept] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newPlatform, setNewPlatform] = useState('');
  const [newTaskStatus, setNewTaskStatus] = useState('');
  const [newLeadStatus, setNewLeadStatus] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [newModelCat, setNewModelCat] = useState<'PV' | 'EV' | 'CV' | 'Other'>('PV');

  // Custom module & custom field builders
  const [newModName, setNewModName] = useState('');
  const [newModHi, setNewModHi] = useState('');
  const [newModGu, setNewModGu] = useState('');
  const [newModFieldLabel, setNewModFieldLabel] = useState('');
  const [newModFields, setNewModFields] = useState<CustomFieldDef[]>([]);

  const [newActFieldLabel, setNewActFieldLabel] = useState('');
  const [newActFieldType, setNewActFieldType] = useState<'text' | 'number' | 'date'>('text');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  async function saveProfileSettings(e: React.FormEvent) {
    e.preventDefault();
    await updateProfile({ displayName, roleTitle, dealershipName, dealershipCity });
    await updateWorkspaceConfig({ reportHeader, managerSignature, aiTone });
    showToast(t.common.saved);
  }

  async function addStringItem(
    key: 'departments' | 'activityCategories' | 'platforms' | 'taskStatuses' | 'leadStatuses',
    val: string,
    clearFn: (s: string) => void
  ) {
    const trimmed = val.trim();
    if (!trimmed) return;
    const list = config[key] || [];
    if (!list.includes(trimmed)) {
      await updateWorkspaceConfig({ [key]: [...list, trimmed] });
    }
    clearFn('');
    showToast(t.common.saved);
  }

  async function removeStringItem(
    key: 'departments' | 'activityCategories' | 'platforms' | 'taskStatuses' | 'leadStatuses',
    val: string
  ) {
    const list = (config[key] || []).filter((x) => x !== val);
    await updateWorkspaceConfig({ [key]: list });
  }

  async function handleAddModel() {
    const trimmed = newModelName.trim();
    if (!trimmed) return;
    const item: VehicleModelItem = {
      id: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: trimmed,
      category: newModelCat,
    };
    await updateWorkspaceConfig({
      vehicleModels: [...config.vehicleModels, item],
    });
    setNewModelName('');
    showToast(t.common.saved);
  }

  async function handleRemoveModel(id: string) {
    await updateWorkspaceConfig({
      vehicleModels: config.vehicleModels.filter((m) => m.id !== id),
    });
  }

  async function handleToggleCoreModule(modId: string) {
    const disabled = new Set(config.disabledCoreModules || []);
    if (disabled.has(modId)) disabled.delete(modId);
    else disabled.add(modId);
    await updateWorkspaceConfig({ disabledCoreModules: Array.from(disabled) });
  }

  async function handleToggleDashboardCard(cardKey: string) {
    const curr = new Set(config.dashboardVisibleCards || ALL_DASHBOARD_CARD_KEYS);
    if (curr.has(cardKey)) curr.delete(cardKey);
    else curr.add(cardKey);
    await updateWorkspaceConfig({ dashboardVisibleCards: Array.from(curr) });
  }

  async function handleCreateCustomModule() {
    const name = newModName.trim();
    if (!name) return;
    const mod: CustomModuleDef = {
      id: `mod_${Date.now()}`,
      name,
      labelHi: newModHi.trim() || undefined,
      labelGu: newModGu.trim() || undefined,
      enabled: true,
      fields: newModFields,
    };
    await updateWorkspaceConfig({
      customModules: [...(config.customModules || []), mod],
    });
    setNewModName('');
    setNewModHi('');
    setNewModGu('');
    setNewModFields([]);
    showToast(t.common.saved);
  }

  async function handleDeleteCustomModule(id: string) {
    await updateWorkspaceConfig({
      customModules: (config.customModules || []).filter((m) => m.id !== id),
    });
  }

  async function handleAddActivityCustomField() {
    const label = newActFieldLabel.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const existing = config.customFields['activities'] || [];
    await updateWorkspaceConfig({
      customFields: {
        ...config.customFields,
        activities: [...existing, { key, label, type: newActFieldType }],
      },
    });
    setNewActFieldLabel('');
    showToast(t.common.saved);
  }

  async function handleRemoveActivityCustomField(key: string) {
    const existing = config.customFields['activities'] || [];
    await updateWorkspaceConfig({
      customFields: {
        ...config.customFields,
        activities: existing.filter((f) => f.key !== key),
      },
    });
  }

  function handleDownloadJsonBackup() {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Digital_Manager_Pro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleImportJsonBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const count = await importFullBackupJson(text);
    showToast(`Imported ${count} records into Firestore.`);
    e.target.value = '';
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.settings.title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.settings.subtitle}</p>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            { id: 'profile', label: t.settings.profileTab },
            { id: 'masters', label: t.settings.mastersTab },
            { id: 'modules', label: t.settings.modulesTab },
            { id: 'backup', label: t.settings.backupTab },
          ] as { id: SettingsTab; label: string }[]
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === tb.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Profile & Language & Theme & Report/AI Settings */}
      {tab === 'profile' && (
        <form
          onSubmit={saveProfileSettings}
          className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 text-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Role / Designation</label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Dealership / Company Name</label>
              <input
                type="text"
                value={dealershipName}
                onChange={(e) => setDealershipName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">City / Territory</label>
              <input
                type="text"
                value={dealershipCity}
                onChange={(e) => setDealershipCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-medium mb-1">Primary Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="gu">ગુજરાતી (Gujarati)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Interface Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as AppTheme)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="light">{t.common.lightMode}</option>
                <option value="dark">{t.common.darkMode}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-medium mb-1">Report Header</label>
              <input
                type="text"
                value={reportHeader}
                onChange={(e) => setReportHeader(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Manager Signature</label>
              <input
                type="text"
                value={managerSignature}
                onChange={(e) => setManagerSignature(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">AI Assistant Tone</label>
              <input
                type="text"
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Masters (Departments, Models, Categories, Platforms, Statuses) */}
      {tab === 'masters' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Vehicle Models */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 md:col-span-2">
            <h3 className="text-sm font-semibold">Vehicle Models</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newModelName}
                onChange={(e) => setNewModelName(e.target.value)}
                placeholder="Model name (e.g. XUV.e8)"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <select
                value={newModelCat}
                onChange={(e) => setNewModelCat(e.target.value as 'PV' | 'EV' | 'CV' | 'Other')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="PV">PV</option>
                <option value="EV">EV</option>
                <option value="CV">CV</option>
                <option value="Other">Other</option>
              </select>
              <button
                type="button"
                onClick={handleAddModel}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.common.add}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {config.vehicleModels.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <span>
                    {m.name} <span className="text-slate-400">({m.category})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveModel(m.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Reusable String Lists */}
          {(
            [
              { key: 'departments', title: 'Departments', val: newDept, set: setNewDept },
              { key: 'activityCategories', title: 'Activity Categories', val: newCategory, set: setNewCategory },
              { key: 'platforms', title: 'Platforms', val: newPlatform, set: setNewPlatform },
              { key: 'taskStatuses', title: 'Task Statuses', val: newTaskStatus, set: setNewTaskStatus },
              { key: 'leadStatuses', title: 'Lead Statuses', val: newLeadStatus, set: setNewLeadStatus },
            ] as const
          ).map((block) => (
            <div
              key={block.key}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h3 className="text-sm font-semibold">{block.title}</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={block.val}
                  onChange={(e) => block.set(e.target.value)}
                  placeholder={`Add ${block.title}`}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={() => addStringItem(block.key, block.val, block.set)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
                >
                  {t.common.add}
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(config[block.key] || []).map((item) => (
                  <div key={item} className="py-1.5 flex items-center justify-between text-xs">
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => removeStringItem(block.key, item)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Modules, Custom Fields & Dashboard Cards */}
      {tab === 'modules' && (
        <div className="space-y-6">
          {/* Enable/Disable Core Modules */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">Core Modules Visibility</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { id: 'activities', label: t.nav.activities },
                { id: 'social', label: t.nav.social },
                { id: 'ads', label: t.nav.ads },
                { id: 'calendar', label: t.nav.calendar },
                { id: 'leads', label: t.nav.leads },
                { id: 'eod', label: t.nav.eod },
                { id: 'reports', label: t.nav.reports },
                { id: 'ai', label: t.nav.ai },
              ].map((m) => {
                const enabled = !(config.disabledCoreModules || []).includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleToggleCoreModule(m.id)}
                    />
                    <span>{m.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dashboard KPI Cards Customizer */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">Customize Dashboard Cards</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {ALL_DASHBOARD_CARD_KEYS.map((cardKey) => {
                const checked = (config.dashboardVisibleCards || ALL_DASHBOARD_CARD_KEYS).includes(
                  cardKey
                );
                return (
                  <label
                    key={cardKey}
                    className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleDashboardCard(cardKey)}
                    />
                    <span>{cardKey}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Custom Fields on Daily Activities */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">Custom Fields (Daily Activities)</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newActFieldLabel}
                onChange={(e) => setNewActFieldLabel(e.target.value)}
                placeholder="Field label (e.g. Branch Code)"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <select
                value={newActFieldType}
                onChange={(e) => setNewActFieldType(e.target.value as 'text' | 'number' | 'date')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
              </select>
              <button
                type="button"
                onClick={handleAddActivityCustomField}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
              >
                + Add Custom Field
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(config.customFields['activities'] || []).map((cf) => (
                <div key={cf.key} className="py-2 flex items-center justify-between text-xs">
                  <span>
                    {cf.label} <span className="text-slate-400">({cf.type})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveActivityCustomField(cf.key)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Create New Custom Module */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold">Create New Custom Module</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newModName}
                onChange={(e) => setNewModName(e.target.value)}
                placeholder="Module Name (e.g. Offline Events)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={newModHi}
                onChange={(e) => setNewModHi(e.target.value)}
                placeholder="Hindi Label (optional)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={newModGu}
                onChange={(e) => setNewModGu(e.target.value)}
                placeholder="Gujarati Label (optional)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={newModFieldLabel}
                onChange={(e) => setNewModFieldLabel(e.target.value)}
                placeholder="Add module field (e.g. Venue / Budget)"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const lbl = newModFieldLabel.trim();
                  if (!lbl) return;
                  setNewModFields((prev) => [
                    ...prev,
                    { key: lbl.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label: lbl, type: 'text' },
                  ]);
                  setNewModFieldLabel('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                + Field
              </button>
              <span className="text-xs text-slate-400">
                Fields: {newModFields.map((f) => f.label).join(', ') || 'None'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCreateCustomModule}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              Create Custom Module
            </button>

            {(config.customModules || []).length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {config.customModules.map((m) => (
                  <div key={m.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold">{m.name}</span>
                      <span className="text-slate-400">
                        {' '}· {m.fields.length} custom fields
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomModule(m.id)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Backup & Restore & Demo Data */}
      {tab === 'backup' && (
        <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Full Workspace Backup & Restore</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Download all your activities, social posts, ad campaigns, calendar plans, leads, and EOD reports as JSON or restore from a backup file.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadJsonBackup}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                <Download className="w-4 h-4" />
                <span>{t.settings.exportBackup}</span>
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-4 h-4" />
                <span>{t.settings.importBackup}</span>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportJsonBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-sm font-semibold">Sample Demo Data Controls</h3>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  await loadDemoData();
                  showToast('Demo records added.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                <Database className="w-4 h-4" />
                <span>{t.common.loadDemoData}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await clearDemoData();
                  showToast('All demo records removed.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 text-xs font-medium"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.common.clearDemoData}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
