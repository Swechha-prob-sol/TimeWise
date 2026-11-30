import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import SmartQuickAdd from './SmartQuickAdd.jsx';
import { categoryApi, goalApi, taskApi, eventApi, noteApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { defaultDeadlineInput, localInputToISO } from '../utils/time.js';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

function blank(tz, type) {
  return {
    title: '',
    description: '',
    when: type === 'goal' ? defaultDeadlineInput(tz, 7, 23) : defaultDeadlineInput(tz, 0, 20),
    endWhen: defaultDeadlineInput(tz, 0, 21),
    allDay: false,
    priority: 'medium',
    category_id: '',
    recurrence: 'none',
    notes: '',
  };
}

export default function QuickAddModal() {
  const { open, close, initialType, prefill, notifyCreated } = useQuickAdd();
  const { user } = useAuth();
  const [type, setType] = useState('task');
  const [form, setForm] = useState(() => blank(user.timezone, 'task'));
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const activeT = initialType || 'task';
    setType(activeT);
    const initialForm = {
      ...blank(user.timezone, activeT),
      ...(prefill || {}),
    };
    if (prefill?.due_at) initialForm.when = prefill.due_at;
    if (prefill?.start_at) initialForm.when = prefill.start_at;
    setForm(initialForm);
    setError('');
    categoryApi.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, [open, initialType, prefill, user.timezone]);

  const set = (k) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: val }));
  };

  const switchType = (t) => {
    setType(t);
    setForm((f) => ({
      ...blank(user.timezone, t),
      title: f.title,
      description: f.description,
      category_id: f.category_id,
      priority: f.priority,
    }));
  };

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Please enter a title.');

    setSaving(true);
    try {
      const base = {
        title: form.title.trim(),
        description: form.description,
        priority: form.priority,
        category_id: form.category_id ? Number(form.category_id) : null,
      };

      if (type === 'goal') {
        const iso = localInputToISO(form.when, user.timezone);
        if (!iso) throw new Error('Please choose a valid deadline.');
        await goalApi.create({ ...base, deadline_at: iso, notes: form.notes });
      } else if (type === 'task') {
        const iso = localInputToISO(form.when, user.timezone);
        if (!iso) throw new Error('Please choose a valid due time.');
        await taskApi.create({
          ...base,
          due_at: iso,
          recurrence_type: form.recurrence,
          notes: form.notes,
        });
      } else if (type === 'event') {
        const startIso = localInputToISO(form.when, user.timezone);
        const endIso = localInputToISO(form.endWhen, user.timezone);
        if (!startIso) throw new Error('Please choose a valid start time.');
        await eventApi.create({
          ...base,
          start_at: startIso,
          end_at: endIso || startIso,
          all_day: form.allDay,
        });
      } else if (type === 'note') {
        await noteApi.create({
          title: form.title.trim(),
          body: form.description || form.notes || '',
        });
      }

      notifyCreated();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Quick Add">
      <div className="space-y-4 pt-1">
        {/* Type tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-subtle/60 p-1.5" role="tablist">
          {['smart', 'task', 'goal', 'event', 'note'].map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={type === t}
              onClick={() => switchType(t)}
              className={`neu-pill flex-1 min-h-[38px] justify-center capitalize ${
                type === t ? 'neu-pill-active' : ''
              }`}
            >
              {t === 'smart' ? '✨ Smart' : t}
            </button>
          ))}
        </div>

        {type === 'smart' ? (
          <SmartQuickAdd compact onCreated={close} />
        ) : (
        <form onSubmit={submit} className="space-y-4">

        <div>
          <label className="label" htmlFor="qa-title">
            {type === 'goal' ? 'Goal Title' : type === 'task' ? 'Task Title' : type === 'event' ? 'Event Title' : 'Note Title'}
          </label>
          <input
            id="qa-title"
            className="input"
            autoFocus
            value={form.title}
            onChange={set('title')}
            maxLength={200}
            placeholder={
              type === 'goal'
                ? 'e.g. Complete Machine Learning Project'
                : type === 'task'
                ? 'e.g. Solve 3 DSA problems'
                : type === 'event'
                ? 'e.g. Project presentation'
                : 'e.g. Project idea notes'
            }
          />
        </div>

        {type !== 'note' && (
          <div>
            <label className="label" htmlFor="qa-when">
              {type === 'goal' ? 'Deadline' : type === 'task' ? 'Due Date & Time' : 'Start Date & Time'} ({user.timezone})
            </label>
            <input
              id="qa-when"
              type="datetime-local"
              className="input"
              value={form.when}
              onChange={set('when')}
            />
          </div>
        )}

        {type === 'event' && (
          <div>
            <label className="label" htmlFor="qa-end-when">End Date & Time</label>
            <input
              id="qa-end-when"
              type="datetime-local"
              className="input"
              value={form.endWhen}
              onChange={set('endWhen')}
            />
          </div>
        )}

        {type !== 'note' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="qa-pri">Priority</label>
              <select id="qa-pri" className="input capitalize" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="qa-cat">Category</label>
              <select id="qa-cat" className="input" value={form.category_id} onChange={set('category_id')}>
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {type === 'task' && (
          <div>
            <label className="label">Recurrence</label>
            <select
              value={form.recurrence}
              onChange={set('recurrence')}
              className="input"
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Repeats Daily</option>
              <option value="weekly">Repeats Weekly</option>
              <option value="monthly">Repeats Monthly</option>
            </select>
          </div>
        )}

        <div>
          <label className="label" htmlFor="qa-desc">
            {type === 'note' ? 'Note Body' : 'Description (optional)'}
          </label>
          <textarea
            id="qa-desc"
            rows="3"
            className="input !h-auto py-2"
            value={form.description}
            onChange={set('description')}
          />
        </div>

        {error && (
          <p className="rounded-xl border border-red-200/60 bg-red-50/80 px-3 py-2 text-sm text-red-600 dark:border-red-500/25 dark:bg-red-900/20 dark:text-red-300" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : `Add ${type}`}
          </button>
        </div>
      </form>
        )}
      </div>
    </Modal>
  );
}
