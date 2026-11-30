import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot, Plus, Sparkles, Clock, AlertCircle, CheckCircle2,
  Trash2, Edit, RefreshCw, Calendar, Mail, FileText, ExternalLink, Filter
} from 'lucide-react';
import { aiToolsApi, smartAddApi } from '../services/api.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';

export default function AIToolsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeToolParam = searchParams.get('tool');

  const [tools, setTools] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals & form state
  const [addToolModalOpen, setAddToolModalOpen] = useState(false);
  const [addAccountModalOpen, setAddAccountModalOpen] = useState(false);
  const [editAccountModalOpen, setEditAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [quotaPasteInput, setQuotaPasteInput] = useState('');
  const [quotaPasteStatus, setQuotaPasteStatus] = useState(null);

  // Add Tool form state
  const [toolName, setToolName] = useState('');
  const [toolColor, setToolColor] = useState('#ec4899');
  const [toolDescription, setToolDescription] = useState('');

  // Add/Edit Account form state
  const [accToolId, setAccToolId] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accLabel, setAccLabel] = useState('');
  const [accDate, setAccDate] = useState('');
  const [accTime, setAccTime] = useState('');
  const [accNotes, setAccNotes] = useState('');

  const loadAll = async () => {
    try {
      setLoading(true);
      const [tRes, aRes, telRes] = await Promise.all([
        aiToolsApi.listTools(),
        aiToolsApi.listAccounts(),
        aiToolsApi.getTelemetry(),
      ]);
      setTools(tRes.tools || []);
      setAccounts(aRes.accounts || []);
      setTelemetry(telRes.telemetry || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateTool = async (e) => {
    e.preventDefault();
    if (!toolName.trim()) return;
    try {
      await aiToolsApi.createTool({
        name: toolName.trim(),
        platform: toolName.trim(),
        color: toolColor,
        description: toolDescription,
      });
      setToolName('');
      setToolDescription('');
      setAddToolModalOpen(false);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!accToolId || !accEmail.trim()) return;
    let refresh_at = null;
    if (accDate) {
      refresh_at = new Date(`${accDate}T${accTime || '12:00'}:00`).toISOString();
    }
    try {
      await aiToolsApi.createAccount({
        tool_id: Number(accToolId),
        email: accEmail.trim(),
        label: accLabel.trim() || undefined,
        refresh_at,
        notes: accNotes,
      });
      setAccEmail('');
      setAccLabel('');
      setAccDate('');
      setAccTime('');
      setAccNotes('');
      setAddAccountModalOpen(false);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount) return;
    let refresh_at = editingAccount.refresh_at;
    if (accDate) {
      refresh_at = new Date(`${accDate}T${accTime || '12:00'}:00`).toISOString();
    }
    try {
      await aiToolsApi.updateAccount(editingAccount.id, {
        email: accEmail.trim(),
        label: accLabel.trim() || undefined,
        refresh_at,
        notes: accNotes,
      });
      setEditingAccount(null);
      setEditAccountModalOpen(false);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const openEditAccount = (acc) => {
    setEditingAccount(acc);
    setAccEmail(acc.email);
    setAccLabel(acc.label || '');
    setAccNotes(acc.notes || '');
    if (acc.refresh_at) {
      const d = new Date(acc.refresh_at);
      setAccDate(d.toISOString().substring(0, 10));
      setAccTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    } else {
      setAccDate('');
      setAccTime('');
    }
    setEditAccountModalOpen(true);
  };

  const handleDeleteAccount = async (id) => {
    if (!window.confirm('Are you sure you want to delete this AI account?')) return;
    try {
      await aiToolsApi.deleteAccount(id);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteTool = async (id, name) => {
    if (!window.confirm(`Delete tool "${name}" and all of its associated accounts?`)) return;
    try {
      await aiToolsApi.deleteTool(id);
      if (activeToolParam === String(id)) {
        setSearchParams({});
      }
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePasteQuotaMessage = async () => {
    if (!quotaPasteInput.trim()) return;
    setQuotaPasteStatus({ type: 'loading', text: 'Analyzing quota message...' });
    try {
      const parsedRes = await smartAddApi.parse(quotaPasteInput);
      const p = parsedRes.parsed;
      if (p.type !== 'quota_refresh' || !p.email) {
        setQuotaPasteStatus({
          type: 'error',
          text: 'Could not extract quota and email. Please ensure the message contains an email and refresh time.'
        });
        return;
      }

      await aiToolsApi.updateQuotaRefresh({
        toolName: p.toolName,
        email: p.email,
        refresh_at: p.refresh_at,
        notes: p.description,
        rawSnippet: quotaPasteInput,
      });

      setQuotaPasteStatus({
        type: 'success',
        text: `Successfully synced quota for ${p.email} on ${p.toolName || 'AI Tool'}! Refresh set for ${new Date(p.refresh_at).toLocaleString()}`
      });
      setQuotaPasteInput('');
      loadAll();
    } catch (err) {
      setQuotaPasteStatus({ type: 'error', text: err.message });
    }
  };

  const filteredAccounts = activeToolParam
    ? accounts.filter((a) => String(a.tool_id) === activeToolParam)
    : accounts;

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌸</span>
            <h1 className="text-2xl font-black tracking-tight text-ink">AI Tools & Account Tracker</h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            Track multi-account quotas, digital live watch countdowns, and paste reset messages seamlessly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAddToolModalOpen(true)}
            className="btn-outline flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold"
          >
            <Plus className="h-4 w-4 text-rose-500" />
            <span>New AI Tool</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (tools.length > 0) setAccToolId(String(tools[0].id));
              setAddAccountModalOpen(true);
            }}
            className="clay-sakura flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold text-rose-700 shadow-sm transition hover:scale-[1.02] dark:text-rose-200"
          >
            <Plus className="h-4 w-4" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Telemetry Summary Cards */}
      {telemetry && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-line/60 bg-surface/70 p-3.5 shadow-clay">
            <p className="text-[11px] font-bold text-muted uppercase">Tools</p>
            <p className="mt-1 text-2xl font-black text-ink">{telemetry.totalTools}</p>
          </div>
          <div className="rounded-2xl border border-line/60 bg-surface/70 p-3.5 shadow-clay">
            <p className="text-[11px] font-bold text-muted uppercase">Accounts</p>
            <p className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">{telemetry.totalAccounts}</p>
          </div>
          <div className="rounded-2xl border border-line/60 bg-surface/70 p-3.5 shadow-clay">
            <p className="text-[11px] font-bold text-muted uppercase">Today's Resets</p>
            <p className="mt-1 text-2xl font-black text-amber-500">{telemetry.refreshingToday}</p>
          </div>
          <div className="rounded-2xl border border-line/60 bg-surface/70 p-3.5 shadow-clay">
            <p className="text-[11px] font-bold text-muted uppercase">Within 3 Days</p>
            <p className="mt-1 text-2xl font-black text-sky-500">{telemetry.refreshingSoon}</p>
          </div>
          <div className="rounded-2xl border border-line/60 bg-surface/70 p-3.5 shadow-clay">
            <p className="text-[11px] font-bold text-muted uppercase">Ready / Overdue</p>
            <p className="mt-1 text-2xl font-black text-emerald-500">{telemetry.overdueCount}</p>
          </div>
          <div className="rounded-2xl border border-rose-200/50 bg-gradient-to-br from-rose-50/70 to-pink-50/40 p-3.5 shadow-clay dark:border-rose-900/30 dark:from-rose-950/20">
            <p className="text-[11px] font-bold text-rose-600 uppercase">Next Reset</p>
            <p className="mt-1 truncate text-xs font-bold text-rose-950 dark:text-rose-200">
              {telemetry.nextAccount ? telemetry.nextAccount.tool_name : 'None'}
            </p>
            {telemetry.nextAccount && (
              <div className="mt-1">
                <DigitalCountdown
                  targetDate={telemetry.nextAccount.refresh_at}
                  size="sm"
                  showDeadline={false}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quota Paste Quick Box */}
      <div className="rounded-3xl border border-rose-200/60 bg-gradient-to-r from-rose-50/40 via-pink-50/20 to-white/40 p-5 shadow-clay dark:border-rose-900/40 dark:from-rose-950/20 dark:to-surface">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-rose-500" />
          <h2 className="text-sm font-bold text-ink">Smart Quota Message Syncer</h2>
        </div>
        <p className="text-xs text-muted mb-3">
          Paste any raw quota reset notification snippet (e.g. from Antigravity, Cursor, Copilot). TimeWise will automatically match the email, tool, and update the countdown watch.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            rows={2}
            value={quotaPasteInput}
            onChange={(e) => setQuotaPasteInput(e.target.value)}
            placeholder="e.g. duuumy01@gmail.com Your plan's baseline quota will refresh on 12/6/2026, 1:42:20 PM."
            className="flex-1 rounded-2xl border border-line bg-surface px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-rose-400 focus:outline-hidden"
          />
          <button
            type="button"
            onClick={handlePasteQuotaMessage}
            className="clay-sakura shrink-0 self-end sm:self-auto rounded-2xl px-5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-200 transition hover:scale-[1.02]"
          >
            Sync Quota
          </button>
        </div>
        {quotaPasteStatus && (
          <div className={`mt-2 rounded-xl p-2.5 text-xs flex items-center gap-2 ${
            quotaPasteStatus.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' :
            quotaPasteStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' :
            'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
          }`}>
            {quotaPasteStatus.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0" />}
            {quotaPasteStatus.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{quotaPasteStatus.text}</span>
          </div>
        )}
      </div>

      {/* Tool Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`rounded-2xl px-3.5 py-1.5 text-xs font-bold transition ${
            !activeToolParam
              ? 'clay-sakura text-rose-700 dark:text-rose-200 shadow-sm'
              : 'btn-ghost text-muted hover:text-ink'
          }`}
        >
          All Accounts ({accounts.length})
        </button>
        {tools.map((t) => (
          <div key={t.id} className="relative group flex items-center">
            <button
              type="button"
              onClick={() => setSearchParams({ tool: String(t.id) })}
              className={`flex items-center gap-2 rounded-2xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeToolParam === String(t.id)
                  ? 'clay-sakura text-rose-700 dark:text-rose-200 shadow-sm'
                  : 'btn-ghost text-muted hover:text-ink'
              }`}
            >
              <div
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: t.color || '#ec4899' }}
              />
              <span>{t.name}</span>
              <span className="rounded-full bg-surface/80 px-1.5 py-0.2 text-[10px] text-muted">
                {t.account_count || 0}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleDeleteTool(t.id, t.name)}
              title="Delete AI Tool"
              className="hidden group-hover:block ml-1 rounded-lg p-1 text-muted hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Accounts List Cards */}
      {filteredAccounts.length === 0 ? (
        <div className="rounded-3xl border border-line/60 bg-surface/50 p-12 text-center shadow-clay">
          <span className="text-4xl">🌸</span>
          <h3 className="mt-2 text-sm font-bold text-ink">No AI Tool Accounts Found</h3>
          <p className="mt-1 text-xs text-muted max-w-sm mx-auto">
            Get started by adding your first account or typing "Add Antigravity" / "Add Cursor" in the smart input!
          </p>
          <button
            type="button"
            onClick={() => {
              if (tools.length > 0) setAccToolId(String(tools[0].id));
              setAddAccountModalOpen(true);
            }}
            className="mt-4 clay-sakura inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Add First Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAccounts.map((acc) => (
            <div
              key={acc.id}
              className="relative rounded-3xl border border-line/60 bg-surface/80 p-5 shadow-clay transition duration-150 hover:shadow-clay-hover"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="grid h-8 w-8 place-items-center rounded-xl text-white font-bold text-xs shadow-xs"
                    style={{ backgroundColor: acc.tool_color || '#ec4899' }}
                  >
                    {acc.tool_name?.slice(0, 1).toUpperCase() || 'A'}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{acc.label || acc.email.split('@')[0]}</h3>
                    <p className="text-[11px] text-muted flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {acc.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditAccount(acc)}
                    className="rounded-xl p-1 text-muted hover:text-ink hover:bg-subtle"
                    title="Edit account"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="rounded-xl p-1 text-muted hover:text-rose-600 hover:bg-rose-50"
                    title="Delete account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Digital Countdown Watch */}
              <div className="mt-4 pt-3 border-t border-line/50">
                <DigitalCountdown
                  targetDate={acc.refresh_at}
                  label="QUOTA REFRESH IN"
                  size="md"
                />
              </div>

              {/* Notes */}
              {acc.notes && (
                <div className="mt-3 rounded-xl bg-subtle/60 p-2.5 text-[11px] text-muted">
                  <p className="line-clamp-2">{acc.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add AI Tool Modal */}
      {addToolModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface border border-rose-200/60 p-6 shadow-pop dark:border-rose-900/40">
            <h3 className="text-base font-bold text-ink">🌸 Add New AI Tool</h3>
            <form onSubmit={handleCreateTool} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Tool Name</label>
                <input
                  type="text"
                  required
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  placeholder="e.g. Antigravity, Cursor, Claude..."
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Brand Color</label>
                <input
                  type="color"
                  value={toolColor}
                  onChange={(e) => setToolColor(e.target.value)}
                  className="h-8 w-16 cursor-pointer rounded-lg border border-line p-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={toolDescription}
                  onChange={(e) => setToolDescription(e.target.value)}
                  placeholder="Notes or workspace details..."
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-line/60">
                <button
                  type="button"
                  onClick={() => setAddToolModalOpen(false)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="clay-sakura rounded-xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200"
                >
                  Create Tool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Account Modal */}
      {addAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface border border-rose-200/60 p-6 shadow-pop dark:border-rose-900/40">
            <h3 className="text-base font-bold text-ink">🌸 Add AI Tool Account</h3>
            <form onSubmit={handleCreateAccount} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">AI Tool</label>
                <select
                  required
                  value={accToolId}
                  onChange={(e) => setAccToolId(e.target.value)}
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                >
                  {tools.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={accEmail}
                  onChange={(e) => setAccEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Account Label (Optional)</label>
                <input
                  type="text"
                  value={accLabel}
                  onChange={(e) => setAccLabel(e.target.value)}
                  placeholder="e.g. Work Pro, Personal, Dummy 01"
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Refresh Date</label>
                  <input
                    type="date"
                    value={accDate}
                    onChange={(e) => setAccDate(e.target.value)}
                    className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Refresh Time</label>
                  <input
                    type="time"
                    value={accTime}
                    onChange={(e) => setAccTime(e.target.value)}
                    className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={accNotes}
                  onChange={(e) => setAccNotes(e.target.value)}
                  placeholder="Quota limits, tiers, reset notes..."
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-line/60">
                <button
                  type="button"
                  onClick={() => setAddAccountModalOpen(false)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="clay-sakura rounded-xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {editAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface border border-rose-200/60 p-6 shadow-pop dark:border-rose-900/40">
            <h3 className="text-base font-bold text-ink">🌸 Edit Account: {editingAccount?.tool_name}</h3>
            <form onSubmit={handleUpdateAccount} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={accEmail}
                  onChange={(e) => setAccEmail(e.target.value)}
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Label</label>
                <input
                  type="text"
                  value={accLabel}
                  onChange={(e) => setAccLabel(e.target.value)}
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Refresh Date</label>
                  <input
                    type="date"
                    value={accDate}
                    onChange={(e) => setAccDate(e.target.value)}
                    className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Refresh Time</label>
                  <input
                    type="time"
                    value={accTime}
                    onChange={(e) => setAccTime(e.target.value)}
                    className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={accNotes}
                  onChange={(e) => setAccNotes(e.target.value)}
                  className="w-full rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-rose-400 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-line/60">
                <button
                  type="button"
                  onClick={() => setEditAccountModalOpen(false)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="clay-sakura rounded-xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
