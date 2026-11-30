import { Link } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { CategoryDot } from '../ui/Bits.jsx';
import DigitalCountdown from '../DigitalCountdown.jsx';
import { getGoalCountdownDeadline } from '../../utils/time.js';

export default function UpcomingDeadlines({ goals, timeZone }) {
  return (
    <Card title="Upcoming deadlines" action={<Link to="/upcoming" className="text-xs font-medium text-brand hover:underline">View all</Link>}>
      {goals.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No deadlines ahead" hint="Goals with deadlines will show up here." />
      ) : (
        <ul className="space-y-4">
          {goals.map((g) => (
            <li key={g.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{g.title}</p>
                <CategoryDot color={g.category_color} name={g.category_name} />
              </div>
              <DigitalCountdown deadline={getGoalCountdownDeadline(g, timeZone)} timeZone={timeZone} size="sm" showDeadline={false} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
