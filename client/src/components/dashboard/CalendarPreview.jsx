import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import Card from '../ui/Card.jsx';
import { Spinner } from '../ui/States.jsx';
import { goalApi, taskApi } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';
import { extractDateOnly, addDaysToYmd } from '../../utils/time.js';

// Compact month view fed by real goals and tasks. Clicking a day opens the full calendar page.
export default function CalendarPreview({ timeZone }) {
  const navigate = useNavigate();
  const { version } = useQuickAdd();
  const { data, loading } = useAsync(
    async () => {
      const [g, t] = await Promise.all([goalApi.list(), taskApi.list()]);
      return { goals: g.goals, tasks: t.tasks };
    },
    [version],
  );

  const events = useMemo(() => {
    if (!data) return [];
    return [
      ...data.goals.map((g) => {
        const endYmd = extractDateOnly(g.end_date, timeZone) || extractDateOnly(g.deadline_at, timeZone);
        const startYmd = extractDateOnly(g.start_date, timeZone) || endYmd;
        const hasRange = startYmd && endYmd && startYmd !== endYmd;
        return {
          id: `g${g.id}`,
          title: g.title,
          start: startYmd || g.deadline_at,
          end: hasRange ? addDaysToYmd(endYmd, 1) : (endYmd || g.deadline_at),
          color: g.category_color || '#fb7185',
          allDay: true,
        };
      }),
      ...data.tasks.map((t) => ({ id: `t${t.id}`, title: t.title, start: t.due_at, color: t.category_color || '#10b981', allDay: true })),
    ];
  }, [data, timeZone]);

  return (
    <Card title="Calendar" bodyClass="p-2 sm:p-4" action={<button className="text-xs font-medium text-brand hover:underline" onClick={() => navigate('/calendar')}>Open</button>}>
      {loading && !data ? (
        <Spinner />
      ) : (
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          timeZone={timeZone}
          height="auto"
          fixedWeekCount={false}
          events={events}
          dayMaxEvents={2}
          headerToolbar={{ left: 'title', right: 'prev,next' }}
          dateClick={() => navigate('/calendar')}
          eventClick={() => navigate('/calendar')}
        />
      )}
    </Card>
  );
}
