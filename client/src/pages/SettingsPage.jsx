import { useState, useEffect } from 'react';
import { Monitor, Moon, Sun, Plus, Trash2, Edit2, Check, Tag, Download } from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { categoryApi, exportApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';

const MODES = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

const PRESET_COLORS = [
  '#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b',
  '#ec4899', '#22c55e', '#ef4444', '#8b5cf6',
  '#f97316', '#64748b'
];

export default function SettingsPage() {
  const { user, updateSettings, logout } = useAuth();
  const { mode, setMode } = useTheme();
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.timezone);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Category management
  const { data: catData, reload: reloadCategories } = useAsync(() => categoryApi.list(), []);
  const categories = catData?.categories || [];

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#6366f1');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('#6366f1');

  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [user.timezone];

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await updateSettings({ name: name.trim(), timezone });
      setMsg({ type: 'ok', text: 'Settings saved.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function pickTheme(id) {
    setMode(id);
    updateSettings({ theme: id }).catch(() => {});
  }

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await categoryApi.create({ name: newCatName.trim(), color: newCatColor });
      setNewCatName('');
      reloadCategories();
    } catch (err) {
      alert('Error creating category: ' + err.message);
    }
  };

  const handleUpdateCategory = async (id) => {
    try {
      await categoryApi.update(id, { name: editCatName.trim(), color: editCatColor });
      setEditingCatId(null);
      reloadCategories();
    } catch (err) {
      alert('Error updating category: ' + err.message);
    }
  };

  const handleDeleteCategory = async (id, isDefault) => {
    if (isDefault) {
      alert('Default categories cannot be deleted.');
      return;
    }
    if (!window.confirm('Delete this category?')) return;
    try {
      await categoryApi.remove(id);
      reloadCategories();
    } catch (err) {
      alert('Error deleting category: ' + err.message);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 sm:space-y-6">
      <div>
        <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
          Settings & Customization
        </h1>
        <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">Manage profile, timezone, categories, and theme appearance.</p>
      </div>

      {/* Appearance */}
      <Card title="Appearance">
        <div className="grid grid-cols-3 gap-3">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => pickTheme(id)}
              aria-pressed={mode === id}
              className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl text-sm font-semibold transition ${
                mode === id
                  ? 'border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 shadow-neu-inset dark:border-indigo-500/30 dark:from-indigo-900/40 dark:to-violet-900/40 dark:text-indigo-400'
                  : 'border border-white/80 bg-surface text-muted shadow-neu hover:text-ink dark:border-white/10'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* Categories Management */}
      <Card title="Categories & Color System">
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted">
            Customize categories and hex colors used across the interactive calendar, goals, tasks, and countdown clocks.
          </p>

          {/* List of existing categories */}
          <div className="space-y-2">
            {categories.map((c) => {
              const isEditing = editingCatId === c.id;
              return (
                <div
                  key={c.id}
                  className="clay-card flex items-center justify-between p-3"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="color"
                        value={editCatColor}
                        onChange={(e) => setEditCatColor(e.target.value)}
                        className="h-8 w-8 rounded-lg cursor-pointer border-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={editCatName}
                        onChange={(e) => setEditCatName(e.target.value)}
                        className="input !min-h-[32px] !text-xs flex-1"
                      />
                      <button
                        onClick={() => handleUpdateCategory(c.id)}
                        className="btn-primary !min-h-[32px] !px-2.5 !text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingCatId(null)}
                        className="btn-ghost !min-h-[32px] !px-2.5 !text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full ring-2 ring-offset-1"
                          style={{ backgroundColor: c.color, ringColor: `${c.color}40` }}
                        />
                        <span className="text-xs font-bold text-ink">{c.name}</span>
                        {c.is_default && (
                          <span className="text-[10px] font-semibold text-muted rounded-full bg-subtle px-2 py-0.5">
                            Default
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingCatId(c.id);
                            setEditCatName(c.name);
                            setEditCatColor(c.color);
                          }}
                          className="btn-ghost !min-h-[28px] !w-7 !p-0"
                          title="Edit"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        {!c.is_default && (
                          <button
                            onClick={() => handleDeleteCategory(c.id, c.is_default)}
                            className="btn-ghost !min-h-[28px] !w-7 !p-0 text-red-400 hover:text-red-500"
                            title="Delete"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add custom category form */}
          <form onSubmit={handleAddCategory} className="flex items-center gap-2 pt-3 border-t border-line/50">
            <input
              type="color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="h-9 w-9 rounded-xl cursor-pointer border-0 bg-transparent"
              title="Pick color"
            />
            <input
              type="text"
              placeholder="New category name..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="input !min-h-[36px] !text-xs flex-1"
            />
            <button type="submit" className="btn-primary !min-h-[36px] !text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </Card>

      {/* Profile & Timezone */}
      <Card title="Profile & Timezone">
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label" htmlFor="s-name">Name</label>
            <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </div>
          <div>
            <label className="label" htmlFor="s-tz">Timezone</label>
            <select id="s-tz" className="input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {!zones.includes(timezone) && <option>{timezone}</option>}
              {zones.map((z) => <option key={z}>{z}</option>)}
            </select>
            <p className="mt-1 text-[11px] text-muted">
              Deadlines are stored as exact UTC instants; your timezone decides how days, streaks, and calendar slots are shown.
            </p>
          </div>
          {msg.text && (
            <p className={`text-sm ${msg.type === 'ok' ? 'text-emerald-600' : 'text-red-500'}`} role="status">
              {msg.text}
            </p>
          )}
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </Card>

      {/* Data Backup & Export */}
      <Card title="Data Backup & Export">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted">
            Download a complete JSON backup of all your goals, tasks, milestones, calendar events, notes, categories, reminders, and productivity records.
          </p>
          <button
            type="button"
            className="btn-outline shrink-0"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                const payload = await exportApi.get();
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `timewise-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              } catch (err) {
                alert('Export failed: ' + err.message);
              } finally {
                setExporting(false);
              }
            }}
          >
            <Download className="h-4 w-4" />
            <span>{exporting ? 'Exporting…' : 'Export Data (JSON)'}</span>
          </button>
        </div>
      </Card>

      {/* Account */}
      <Card title="Account">
        <button className="btn-outline" onClick={logout}>Sign out</button>
      </Card>
    </div>
  );
}
