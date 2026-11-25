import { useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const MODES = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export default function SettingsPage() {
  const { user, updateSettings, logout } = useAuth();
  const { mode, setMode } = useTheme();
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.timezone);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-sm text-muted">Profile, timezone and appearance.</p>
      </div>

      <Card title="Appearance">
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => pickTheme(id)}
              aria-pressed={mode === id}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border text-sm font-medium transition ${mode === id ? 'border-brand bg-brand-soft text-brand' : 'border-line text-muted hover:bg-subtle'}`}
            >
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Profile & timezone">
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
            <p className="mt-1 text-[11px] text-muted">Deadlines are stored as exact moments in time; your timezone decides how days, streaks and times are shown.</p>
          </div>
          {msg.text && <p className={`text-sm ${msg.type === 'ok' ? 'text-emerald-600' : 'text-red-500'}`} role="status">{msg.text}</p>}
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </form>
      </Card>

      <Card title="Account">
        <button className="btn-outline" onClick={logout}>Sign out</button>
      </Card>
    </div>
  );
}
