import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { ProgressBar } from '../ui/Bits.jsx';

const shade = (r) => {
  if (r.planned === 0) return 'bg-subtle/60 shadow-neu-inset';
  if (r.completion_pct === 100) return 'bg-gradient-to-t from-emerald-500 to-emerald-400 shadow-sm';
  if (r.completion_pct >= 50) return 'bg-emerald-400/50';
  return 'bg-emerald-300/30';
};

export default function StreakCard({ streak, week, todayProgress }) {
  const weekday = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });
  return (
    <Card
      title="Productivity streak"
      action={<Link to="/analytics" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">Analytics</Link>}
    >
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 text-orange-500 dark:from-orange-900/40 dark:to-amber-900/40">
          <Flame className="h-8 w-8" />
        </div>
        <div>
          <p className="text-4xl font-bold leading-none tabular-nums">
            {streak.current}<span className="ml-1 text-sm font-normal text-muted">day{streak.current === 1 ? '' : 's'}</span>
          </p>
          <p className="mt-1 text-xs text-muted">Longest streak: {streak.longest} day{streak.longest === 1 ? '' : 's'}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Last 7 days">
        {week.map((d) => (
          <div key={d.day} className="flex flex-col items-center gap-1" title={`${d.day}: ${d.completed}/${d.planned} tasks`}>
            <div className={`h-10 w-full rounded-lg ${shade(d)}`} />
            <span className="text-[10px] font-medium text-muted">{weekday(d.day)}</span>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted">Today's progress</span>
          <span className="font-semibold tabular-nums">{todayProgress.completed}/{todayProgress.planned} tasks</span>
        </div>
        <ProgressBar value={todayProgress.completion_pct} color="rgb(16 185 129)" />
      </div>
    </Card>
  );
}
