import { useState, useEffect } from 'react';
import { Monitor, Moon, Sun, Plus, Trash2, Edit2, Check, Tag } from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { categoryApi } from '../services/api.js';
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
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Settings & Customization</h1>
        <p className="text-sm text-muted">Manage profile, timezone, categories, and theme appearance.</p>
      </div>

      {/* Appearance */}
      <Card title="Appearance">
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => pickTheme(id)}
              aria-pressed={mode === id}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border text-sm font-medium transition ${
                mode === id ? 'border-brand bg-brand-soft text-brand' : 'border-line text-muted hover:bg-subtle'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* Categories Management */}
      <Card title="Categories & Color System">
        <div className="space-y-4">
          <p className="text-xs text-muted">
            Customize categories and hex colors used across the interactive calendar, goals, tasks, and countdown clocks.
          </p>

          {/* List of existing categories */}
          <div className="space-y-2">
            {categories.map((c) => {
              const isEditing = editingCatId === c.id;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface p-2.5"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="color"
                        value={editCatColor}
                        onChange={(e) => setEditCatColor(e.target.value)}
                        className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={editCatName}
                        onChange={(e) => setEditCatName(e.target.value)}
                        className="input !h-7 !text-xs flex-1"
                      />
                      <button
                        onClick={() => handleUpdateCategory(c.id)}
                        className="btn-primary !h-7 !px-2 !text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingCatId(null)}
                        className="btn-ghost !h-7 !px-2 !text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="text-xs font-semibold text-ink">{c.name}</span>
                        {c.is_default && (
                          <span className="text-[10px] text-muted rounded bg-subtle px-1.5 py-0.5">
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
                          className="btn-ghost !h-7 !w-7 !p-0"
                          title="Edit"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        {!c.is_default && (
                          <button
                            onClick={() => handleDeleteCategory(c.id, c.is_default)}
                            className="btn-ghost !h-7 !w-7 !p-0 text-red-400 hover:text-red-500"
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
          <form onSubmit={handleAddCategory} className="flex items-center gap-2 pt-2 border-t border-line">
            <input
              type="color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent"
              title="Pick color"
            />
            <input
              type="text"
              placeholder="New category name..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="input !h-8 !text-xs flex-1"
            />
            <button type="submit" className="btn-primary !h-8 !text-xs">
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

      {/* Account */}
      <Card title="Account">
        <button className="btn-outline" onClick={logout}>Sign out</button>
      </Card>
    </div>
  );
}
