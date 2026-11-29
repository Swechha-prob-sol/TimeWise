import { Link } from 'react-router-dom';
import { Flag, Target } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { ProgressBar } from '../ui/Bits.jsx';
import { formatDate } from '../../utils/time.js';

export default function GoalProgress({ goals, milestones, timeZone }) {
  return (
    <Card
      title="Goal progress & milestones"
      action={<Link to="/roadmap" className="text-xs font-medium text-brand hover:underline">View Roadmap</Link>}
    >
      {goals.length === 0 ? (
        <EmptyState icon={Target} title="No goals yet" hint="Create a goal and break it into milestones." />
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3.5">
            {goals.slice(0, 4).map((g) => (
              <li key={g.id}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <p className="truncate text-sm font-medium">{g.title}</p>
                  <span className="text-xs tabular-nums text-muted">{g.progress}%</span>
                </div>
                <ProgressBar value={g.progress} color={g.category_color || undefined} />
                {g.milestone_total > 0 && (
                  <p className="mt-1 text-[11px] text-muted">{g.milestone_done}/{g.milestone_total} milestones done</p>
                )}
              </li>
            ))}
          </ul>
          {milestones.length > 0 && (
            <div className="border-t border-line pt-3">
              <p className="mb-2 text-xs font-medium text-muted">Next milestones</p>
              <ul className="space-y-2">
                {milestones.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 text-sm">
                    <Flag className="h-3.5 w-3.5 shrink-0 text-brand" />
                    <span className="min-w-0 flex-1 truncate">{m.title} <span className="text-muted">· {m.goal_title}</span></span>
                    <span className="shrink-0 text-xs text-muted">{formatDate(m.deadline_at, timeZone)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
