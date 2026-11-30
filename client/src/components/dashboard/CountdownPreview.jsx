import { Link } from 'react-router-dom';
import { Gauge } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { CategoryDot, PriorityBadge, ProgressBar } from '../ui/Bits.jsx';
import DigitalCountdown from '../DigitalCountdown.jsx';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';
import { getGoalCountdownDeadline } from '../../utils/time.js';

function GoalClock({ goal, timeZone, size }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{goal.title}</p>
          <CategoryDot color={goal.category_color} name={goal.category_name} />
        </div>
        <PriorityBadge priority={goal.priority} />
      </div>
      <DigitalCountdown deadline={getGoalCountdownDeadline(goal, timeZone)} completed={goal.status === 'completed'} completedAt={goal.completed_at} timeZone={timeZone} size={size} />
      <div className="flex items-center gap-2 px-0.5">
        <ProgressBar value={goal.progress} />
        <span className="w-9 text-right text-xs tabular-nums text-muted">{goal.progress}%</span>
      </div>
    </div>
  );
}

// Dashboard preview: the most urgent goal gets a large clock, the next ones compact clocks.
export default function CountdownPreview({ goals, timeZone }) {
  const { openQuickAdd } = useQuickAdd();
  const [urgent, ...rest] = goals;
  return (
    <Card
      title="Countdown Wall"
      action={<Link to="/countdown-wall" className="text-xs font-medium text-brand hover:underline">View all</Link>}
    >
      {!urgent ? (
        <EmptyState
          icon={Gauge}
          title="No active countdowns"
          hint="Every goal you create gets its own digital countdown clock."
          action={<button className="btn-primary mt-2" onClick={() => openQuickAdd('goal')}>Create a goal</button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <div className="md:col-span-2 xl:col-span-1"><GoalClock goal={urgent} timeZone={timeZone} size="md" /></div>
          {/* Phones show only the single most urgent clock; the rest are in Upcoming Deadlines. */}
          {rest.slice(0, 2).map((g) => (
            <div key={g.id} className="hidden md:block"><GoalClock goal={g} timeZone={timeZone} size="md" /></div>
          ))}
        </div>
      )}
    </Card>
  );
}
