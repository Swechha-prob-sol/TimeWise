import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { dashboardApi } from '../services/api.js';
import { greeting } from '../utils/time.js';
import { ErrorState, Spinner } from '../components/ui/States.jsx';
import SummaryCards from '../components/dashboard/SummaryCards.jsx';
import TodayTasks from '../components/dashboard/TodayTasks.jsx';
import CountdownPreview from '../components/dashboard/CountdownPreview.jsx';
import UpcomingDeadlines from '../components/dashboard/UpcomingDeadlines.jsx';
import CalendarPreview from '../components/dashboard/CalendarPreview.jsx';
import GoalProgress from '../components/dashboard/GoalProgress.jsx';
import StreakCard from '../components/dashboard/StreakCard.jsx';
import RecentNotifications from '../components/dashboard/RecentNotifications.jsx';
import SmartQuickAdd from '../components/SmartQuickAdd.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { version, openQuickAdd } = useQuickAdd();
  const { data, loading, error, reload } = useAsync(() => dashboardApi.get(), [version]);
  const tz = user.timezone;

  const dateLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-3xl">
            {greeting(tz)}, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-0.5 text-sm font-medium text-muted">{dateLabel}</p>
        </div>
        <button
          className="btn-primary hidden sm:inline-flex"
          onClick={() => openQuickAdd('goal')}
        >
          <Plus className="h-4 w-4" />
          <span>New goal</span>
        </button>
      </div>

      <SmartQuickAdd onCreated={reload} />

      {loading && !data && <Spinner label="Loading your dashboard…" />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}

      {data && (
        <>
          {/* On phones the DOM order below is the priority order: tasks, urgent countdown, deadlines, progress. */}
          <div className="hidden lg:block">
            <SummaryCards goals={data.goals} />
          </div>
          <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-3">
            <TodayTasks tasks={data.todayTasks} timeZone={tz} onChanged={reload} />
            <div className="lg:col-span-2">
              <CountdownPreview goals={data.upcomingGoals.slice(0, 3)} timeZone={tz} />
            </div>
            <UpcomingDeadlines goals={data.upcomingGoals.slice(0, 4)} timeZone={tz} />
            <div className="lg:col-span-2">
              <CalendarPreview timeZone={tz} />
            </div>
            <StreakCard
              streak={data.streak}
              week={data.week}
              todayProgress={data.todayProgress}
            />
            <div className="lg:col-span-2">
              <GoalProgress
                goals={data.upcomingGoals}
                milestones={data.milestones}
                timeZone={tz}
              />
            </div>
            <RecentNotifications
              notifications={data.notifications}
              unread={data.unreadNotifications}
              timeZone={tz}
            />
          </div>
          <div className="lg:hidden">
            <SummaryCards goals={data.goals} />
          </div>
        </>
      )}
    </div>
  );
}
