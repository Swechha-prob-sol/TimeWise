import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { ProgressBar } from '../ui/Bits.jsx';

const shade = (r) => {
  if (r.planned === 0) return 'bg-subtle';
  if (r.completion_pct === 100) return 'bg-emerald-500';
  if (r.completion_pct >= 50) return 'bg-emerald-500/50';
  return 'bg-emerald-500/20';
};

export default function StreakCard({ streak, week, todayProgress }) {
  const weekday = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });
  return (
    <Card
      title="Productivity streak"
      action={<Link to="/analytics" className="text-xs font-medium text-brand hover:underline">Analytics</Link>}
    >
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-500/10 text-orange-500">
          <Flame className="h-7 w-7" />
        </div>
        <div>
          <p className="text-3xl font-semibold leading-none tabular-nums">
            {streak.current}<span className="ml-1 text-sm font-normal text-muted">day{streak.current === 1 ? '' : 's'}</span>
          </p>
          <p className="mt-1 text-xs text-muted">Longest streak: {streak.longest} day{streak.longest === 1 ? '' : 's'}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Last 7 days">
        {week.map((d) => (
          <div key={d.day} className="flex flex-col items-center gap-1" title={`${d.day}: ${d.completed}/${d.planned} tasks`}>
            <div className={`h-8 w-full rounded-md ${shade(d)}`} />
            <span className="text-[10px] text-muted">{weekday(d.day)}</span>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted">Today's progress</span>
          <span className="tabular-nums">{todayProgress.completed}/{todayProgress.planned} tasks</span>
        </div>
        <ProgressBar value={todayProgress.completion_pct} color="rgb(16 185 129)" />
      </div>
    </Card>
  );
}
