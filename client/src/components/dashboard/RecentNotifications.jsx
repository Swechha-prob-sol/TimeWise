import { Bell } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { EmptyState } from '../ui/States.jsx';
import { formatDate, formatTime } from '../../utils/time.js';
import { useNotifications } from '../../context/NotificationContext.jsx';

export default function RecentNotifications({ notifications, unread, timeZone }) {
  const { openNotifications } = useNotifications();

  return (
    <Card
      title="Recent notifications"
      action={
        <button
          onClick={openNotifications}
          className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 flex items-center gap-1.5"
        >
          {unread > 0 && (
            <span className="rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-2 py-0.5 text-[10px] font-bold text-white">
              {unread} new
            </span>
          )}
          <span>View all</span>
        </button>
      }
    >
      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" hint="Reminders and deadline alerts will appear here." />
      ) : (
        <ul className="space-y-1">
          {notifications.map((n) => (
            <li
              key={n.id}
              onClick={openNotifications}
              className="flex gap-3 rounded-xl px-2 py-2.5 -mx-2 cursor-pointer transition hover:bg-subtle/60"
            >
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.read_at ? 'bg-line/80' : 'bg-gradient-to-r from-indigo-500 to-violet-500'}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{n.title}</p>
                {n.body && <p className="truncate text-xs text-muted">{n.body}</p>}
                <p className="mt-0.5 text-[11px] text-muted">
                  {formatDate(n.created_at, timeZone)} · {formatTime(n.created_at, timeZone)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
