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
          <Link to="/tasks" className="text-xs font-medium text-brand hover:underline">
            View all
          </Link>
          <button className="btn-ghost h-8 !min-h-0 px-2 text-xs" onClick={() => openQuickAdd('task')}>
            <Plus className="h-3.5 w-3.5" />Add
          </button>
        </div>
      }
    >
      {error && <p className="mb-2 text-xs text-red-500" role="alert">{error}</p>}
      {tasks.length === 0 ? (
        <EmptyState icon={ListTodo} title="Nothing planned for today" hint="Add a task to start building your streak." />
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((t) => {
            const done = t.status === 'completed';
            return (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <button
                  onClick={() => toggle(t)}
                  disabled={busy === t.id}
                  aria-label={done ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-line hover:border-brand'}`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-medium ${done ? 'text-muted line-through' : ''}`}>{t.title}</p>
                  <p className={`text-xs ${t.is_overdue ? 'text-red-500' : 'text-muted'}`}>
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
