import { useState, useEffect, useRef } from 'react';
import { Sparkles, Mic, MicOff, Check, X, AlertTriangle, Loader2, Calendar, Clock, Tag } from 'lucide-react';
import { smartAddApi, categoryApi } from '../services/api.js';
import { useQuickAdd } from '../context/QuickAddContext.jsx';

const EXAMPLES = [
  'Prepare for SDE exam from 12 to 17 December',
  'Complete DBMS preparation by 8 December',
  'Add Antigravity',
  'Learn React by 25 December',
];

const TYPES = [
  { id: 'goal', label: '🌸 Goal' },
  { id: 'task', label: 'Task' },
  { id: 'event', label: 'Calendar Event' },
  { id: 'ai_tool', label: 'AI Tool' },
  { id: 'quota_refresh', label: 'Quota Reset' },
  { id: 'reminder', label: 'Reminder' },
];

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

export default function SmartQuickAdd({ onCreated, compact = false }) {
  const { notifyCreated } = useQuickAdd();
  const [text, setText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [draft, setDraft] = useState(null);
  const [categories, setCategories] = useState([]);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    categoryApi.list().then((r) => setCategories(r.categories || [])).catch(() => {});
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoice = () => {
    if (!speechSupported) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setListening(true);
      setError('');
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setText(transcript.trim());
    };

    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(`Voice input error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleParse = async (e) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setParsing(true);
    setError('');
    setSuccessMsg('');
    try {
      const { parsed } = await smartAddApi.parse(trimmed);
      setDraft({
        type: parsed.type || 'goal',
        title: parsed.title || trimmed,
        description: parsed.description || '',
        date: parsed.date || '',
        startDate: parsed.startDate || '',
        endDate: parsed.endDate || '',
        startTime: parsed.startTime || '',
        endTime: parsed.endTime || '',
        allDay: Boolean(parsed.allDay),
        priority: parsed.priority || 'medium',
        category_id: parsed.category_id || '',
        recurrence_type: parsed.recurrence_type || 'none',
        recurrence_interval: parsed.recurrence_interval || 1,
        offset_minutes: parsed.offset_minutes ?? null,
        toolName: parsed.toolName || '',
        email: parsed.email || '',
        refresh_at: parsed.refresh_at || null,
        command: parsed.command || '',
        needsClarification: parsed.needsClarification || [],
      });
    } catch (err) {
      setError(err.message || 'Could not understand input. Please try again.');
    } finally {
      setParsing(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!draft) return;

    if (draft.type !== 'reminder' && draft.type !== 'ai_tool' && draft.type !== 'command' && !draft.date && !draft.endDate && draft.type !== 'quota_refresh') {
      setError('Please select a date before saving.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await smartAddApi.confirm({
        type: draft.type,
        title: draft.title?.trim() || '',
        description: draft.description,
        date: draft.date || null,
        startDate: draft.startDate || null,
        endDate: draft.endDate || null,
        startTime: draft.startTime || null,
        endTime: draft.endTime || null,
        allDay: !draft.startTime,
        priority: draft.priority,
        category_id: draft.category_id ? Number(draft.category_id) : null,
        recurrence_type: draft.recurrence_type || 'none',
        recurrence_interval: draft.recurrence_interval || 1,
        offset_minutes: draft.offset_minutes ?? null,
        toolName: draft.toolName || undefined,
        email: draft.email || undefined,
        refresh_at: draft.refresh_at || undefined,
        command: draft.command || undefined,
      });

      setDraft(null);
      setText('');
      setSuccessMsg(
        res.message ||
        (res.duplicate
          ? `"${res.item?.title || draft.title}" is already saved.`
          : `Saved "${res.item?.title || draft.title || draft.toolName}" successfully!`)
      );
      setTimeout(() => setSuccessMsg(''), 4000);
      notifyCreated();
      if (onCreated) onCreated();
    } catch (err) {
      setError(err.message || 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const updateDraft = (patch) => setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <section
      aria-label="Smart Quick Add"
      className={
        compact
          ? 'space-y-3'
          : 'clay-card space-y-3 p-4 sm:p-5'
      }
    >
      {!compact && (
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-100 to-pink-100 text-rose-600 dark:from-rose-900/40 dark:to-pink-900/40 dark:text-rose-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink sm:text-base">
                Smart Quick Add
              </h2>
              <p className="text-xs text-muted">
                Just say it, TimeWise saves it — type or speak naturally.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleParse} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              listening
                ? 'Listening… speak now'
                : 'What do you need to remember? e.g. "8 December PPT presentation of DBMS Niharika"'
            }
            className="input w-full pr-11"
            disabled={parsing || saving}
          />
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              title={listening ? 'Stop voice input' : 'Speak using microphone'}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-xl p-1.5 transition ${
                listening
                  ? 'animate-pulse bg-red-500/15 text-red-500'
                  : 'text-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={parsing || saving || !text.trim()}
          className="btn-primary shrink-0 justify-center"
        >
          {parsing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Parsing…</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Smart Add</span>
            </>
          )}
        </button>
      </form>

      {!draft && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-muted">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setText(ex)}
              className="neu-pill !min-h-[34px] max-w-full whitespace-normal text-left !px-2.5 !py-1 !text-[11px] transition hover:shadow-neu-inset"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200/60 bg-red-50/80 px-3 py-2 text-xs text-red-600 dark:border-red-500/25 dark:bg-red-900/20 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200/60 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-900/20 dark:text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {draft && (
        <form
          onSubmit={handleConfirm}
          className="glass-panel space-y-3 rounded-2xl p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
              Confirm & Save
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateDraft({ type: t.id })}
                  className={`neu-pill !min-h-[32px] !px-2.5 !text-xs ${
                    draft.type === t.id ? 'neu-pill-active' : ''
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {draft.needsClarification?.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200/60 bg-amber-50/80 px-3 py-2 text-xs text-amber-700 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div>
                {draft.needsClarification.includes('date') && (
                  <p>No date was detected in your sentence. Please pick a date below.</p>
                )}
                {draft.needsClarification.includes('meridiem') && (
                  <p>AM/PM was not specified — please verify the start time below.</p>
                )}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label text-xs" htmlFor="sqa-title">Title / Name</label>
              <input
                id="sqa-title"
                className="input"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                required
                maxLength={200}
              />
            </div>

            {/* Date Range or Single Date */}
            {draft.startDate && draft.endDate ? (
              <div className="sm:col-span-2 grid grid-cols-2 gap-2 rounded-2xl bg-rose-50/60 p-2.5 dark:bg-rose-950/20">
                <div>
                  <label className="label flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300">
                    <Calendar className="h-3 w-3" /> Start Date
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={draft.startDate}
                    onChange={(e) => updateDraft({ startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300">
                    <Calendar className="h-3 w-3" /> End Date (Deadline)
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={draft.endDate}
                    onChange={(e) => updateDraft({ endDate: e.target.value, date: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="label flex items-center gap-1 text-xs" htmlFor="sqa-date">
                  <Calendar className="h-3 w-3" /> Date / Deadline
                </label>
                <input
                  id="sqa-date"
                  type="date"
                  className="input"
                  value={draft.date}
                  onChange={(e) => updateDraft({ date: e.target.value })}
                  required={draft.type !== 'reminder' && draft.type !== 'ai_tool' && draft.type !== 'quota_refresh'}
                />
              </div>
            )}

            {/* Timing Mode / Details */}
            <div className="sm:col-span-2 rounded-2xl bg-rose-50/40 p-3 border border-rose-200/50 dark:bg-rose-950/20 dark:border-rose-900/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                  🌸 Timing: {draft.allDay ? 'Full Day (Default)' : 'Specific Time'}
                </span>
                <button
                  type="button"
                  onClick={() => updateDraft({ allDay: !draft.allDay, startTime: draft.allDay ? '09:00' : '' })}
                  className="rounded-lg bg-surface px-2.5 py-1 text-[11px] font-semibold text-rose-600 shadow-xs hover:bg-subtle"
                >
                  {draft.allDay ? 'Change to Specific Time' : 'Switch to Full Day'}
                </button>
              </div>

              {!draft.allDay && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="label flex items-center gap-1 text-xs" htmlFor="sqa-start">
                      <Clock className="h-3 w-3" /> Start Time
                    </label>
                    <input
                      id="sqa-start"
                      type="time"
                      className="input"
                      value={draft.startTime}
                      onChange={(e) => updateDraft({ startTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor="sqa-end">End Time (Optional)</label>
                    <input
                      id="sqa-end"
                      type="time"
                      className="input"
                      value={draft.endTime}
                      onChange={(e) => updateDraft({ endTime: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="label flex items-center gap-1 text-xs" htmlFor="sqa-cat">
                <Tag className="h-3 w-3" /> Category
              </label>
              <select
                id="sqa-cat"
                className="input"
                value={draft.category_id}
                onChange={(e) => updateDraft({ category_id: e.target.value })}
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label text-xs" htmlFor="sqa-priority">Priority</label>
              <select
                id="sqa-priority"
                className="input"
                value={draft.priority}
                onChange={(e) => updateDraft({ priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="label text-xs" htmlFor="sqa-desc">Description / Context</label>
              <input
                id="sqa-desc"
                className="input"
                value={draft.description}
                onChange={(e) => updateDraft({ description: e.target.value })}
                placeholder="Optional notes, person, or context"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="btn-ghost"
              disabled={saving}
            >
              <X className="h-4 w-4" />
              <span>Cancel</span>
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>Confirm & Save</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
