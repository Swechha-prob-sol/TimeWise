import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ListTodo, Plus } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { PriorityBadge } from '../ui/Bits.jsx';
import { taskApi } from '../../services/api.js';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';
import { formatTime } from '../../utils/time.js';

export default function TodayTasks({ tasks, timeZone, onChanged }) {
  const { openQuickAdd } = useQuickAdd();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  async function toggle(task) {
    setBusy(task.id);
    setError('');
    try {
      await taskApi.update(task.id, { status: task.status === 'completed' ? 'pending' : 'completed' });
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card
      title="Today's tasks"
      action={
        <div className="flex items-center gap-2">
          <Link to="/tasks" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            View all
          </Link>
          <button className="btn-ghost !min-h-[32px] px-2 text-xs" onClick={() => openQuickAdd('task')}>
            <Plus className="h-3.5 w-3.5" />Add
          </button>
        </div>
      }
    >
      {error && <p className="mb-2 text-xs text-red-500" role="alert">{error}</p>}
      {tasks.length === 0 ? (
        <EmptyState icon={ListTodo} title="Nothing planned for today" hint="Add a task to start building your streak." />
      ) : (
        <ul className="space-y-1">
          {tasks.map((t) => {
            const done = t.status === 'completed';
            return (
              <li key={t.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 -mx-2 transition hover:bg-subtle/50">
                <button
                  onClick={() => toggle(t)}
                  disabled={busy === t.id}
                  aria-label={done ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-xl border-2 transition ${done ? 'border-emerald-400 bg-emerald-500 text-white shadow-none' : 'border-line bg-surface shadow-neu hover:border-brand hover:shadow-neu-inset'}`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-medium ${done ? 'text-muted line-through opacity-60' : ''}`}>{t.title}</p>
                  <p className={`text-xs ${t.is_overdue ? 'font-medium text-red-500' : 'text-muted'}`}>
                    {t.is_overdue ? 'Overdue · ' : ''}{formatTime(t.due_at, timeZone)}
                  </p>
                </div>
                <PriorityBadge priority={t.priority} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
