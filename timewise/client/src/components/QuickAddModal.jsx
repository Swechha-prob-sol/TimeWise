import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import { categoryApi, goalApi, taskApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { defaultDeadlineInput, localInputToISO } from '../utils/time.js';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

function blank(tz, type) {
  return {
    title: '',
    description: '',
    when: type === 'goal' ? defaultDeadlineInput(tz, 7, 23) : defaultDeadlineInput(tz, 0, 20),
    priority: 'medium',
    category_id: '',
  };
}

export default function QuickAddModal() {
  const { open, close, initialType, notifyCreated } = useQuickAdd();
  const { user } = useAuth();
  const [type, setType] = useState('task');
  const [form, setForm] = useState(() => blank(user.timezone, 'task'));
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setForm(blank(user.timezone, initialType));
    setError('');
    categoryApi.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, [open, initialType, user.timezone]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const switchType = (t) => { setType(t); setForm((f) => ({ ...blank(user.timezone, t), title: f.title, description: f.description })); };

  async function submit(e) {
    e.preventDefault();
    setError('');
    const iso = localInputToISO(form.when, user.timezone);
    if (!form.title.trim()) return setError('Please enter a title.');
    if (!iso) return setError('Please choose a date and time.');
    setSaving(true);
    try {
      const base = {
        title: form.title.trim(),
        description: form.description,
        priority: form.priority,
        category_id: form.category_id ? Number(form.category_id) : null,
      };
      if (type === 'goal') await goalApi.create({ ...base, deadline_at: iso });
      else await taskApi.create({ ...base, due_at: iso });
      notifyCreated();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Quick add">
      <form onSubmit={submit} className="space-y-4 pt-2">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1" role="tablist">
          {['task', 'goal'].map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={type === t}
              onClick={() => switchType(t)}
              className={`min-h-[40px] rounded-lg text-sm font-medium capitalize transition ${type === t ? 'bg-surface shadow-card' : 'text-muted'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div>
          <label className="label" htmlFor="qa-title">{type === 'goal' ? 'Goal title' : 'Task title'}</label>
          <input id="qa-title" className="input" autoFocus value={form.title} onChange={set('title')} maxLength={200}
            placeholder={type === 'goal' ? 'e.g. Complete Java Collections Framework' : 'e.g. Solve 3 DSA problems'} />
        </div>

        <div>
          <label className="label" htmlFor="qa-when">{type === 'goal' ? 'Deadline' : 'Due'} ({user.timezone})</label>
          <input id="qa-when" type="datetime-local" className="input" value={form.when} onChange={set('when')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="qa-pri">Priority</label>
            <select id="qa-pri" className="input capitalize" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="qa-cat">Category</label>
            <select id="qa-cat" className="input" value={form.category_id} onChange={set('category_id')}>
              <option value="">None</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="qa-desc">Description (optional)</label>
          <textarea id="qa-desc" className="input min-h-[80px] py-2" value={form.description} onChange={set('description')} />
        </div>

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300" role="alert">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={close}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : `Add ${type}`}</button>
        </div>
      </form>
    </Modal>
  );
}
