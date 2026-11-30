import { useState, useMemo } from 'react';
import {
  CalendarClock,
  Clock,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ArrowUpDown,
  Search,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { goalApi, taskApi, categoryApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';

export default function UpcomingDeadlinesPage() {
  const { user } = useAuth();
  const { openQuickAdd, version } = useQuickAdd();

  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'goal' | 'task'
  const [search, setSearch] = useState('');

  const tz = user.timezone;

  // Load goals, tasks, categories
  const { data: goalData, loading: goalsLoading } = useAsync(() => goalApi.list(), [version]);
  const { data: taskData, loading: tasksLoading } = useAsync(() => taskApi.list(), [version]);
  const { data: catData } = useAsync(() => categoryApi.list(), []);

  const goals = goalData?.goals || [];
  const tasks = taskData?.tasks || [];
  const categories = catData?.categories || [];

  // Group all uncompleted targets
  const sections = useMemo(() => {
    const now = new Date();
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const tomorrowEnd = new Date(todayEnd.getTime() + 24 * 60 * 60 * 1000);
    const thisWeekEnd = new Date(todayEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nextWeekEnd = new Date(todayEnd.getTime() + 14 * 24 * 60 * 60 * 1000);
    const thisMonthEnd = new Date(todayEnd.getTime() + 30 * 24 * 60 * 60 * 1000);

    const unified = [
      ...goals
        .filter((g) => g.status !== 'completed')
        .map((g) => ({
          id: `goal-${g.id}`,
          rawId: g.id,
          type: 'goal',
          title: g.title,
          description: g.description,
          deadline: g.deadline_at,
          priority: g.priority,
          progress: g.progress,
          categoryName: g.category_name,
          categoryColor: g.category_color,
          completed: false,
        })),
      ...tasks
        .filter((t) => t.status !== 'completed')
        .map((t) => ({
          id: `task-${t.id}`,
          rawId: t.id,
          type: 'task',
          title: t.title,
          description: t.description,
          deadline: t.due_at,
          priority: t.priority,
          progress: t.status === 'in_progress' ? 50 : 0,
          categoryName: t.category_name,
          categoryColor: t.category_color,
          completed: false,
        })),
    ];

    // Filter
    const filtered = unified.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter && item.categoryName !== categoryFilter) return false;
      if (priorityFilter && item.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return item.title.toLowerCase().includes(q) || (item.description && item.description.toLowerCase().includes(q));
      }
      return true;
    });

    const groups = {
      overdue: [],
      dueToday: [],
      dueTomorrow: [],
      dueThisWeek: [],
      dueNextWeek: [],
      dueThisMonth: [],
      later: [],
    };

    for (const item of filtered) {
      const dt = new Date(item.deadline);
      if (dt < now) {
        groups.overdue.push(item);
      } else if (dt <= todayEnd) {
        groups.dueToday.push(item);
      } else if (dt <= tomorrowEnd) {
        groups.dueTomorrow.push(item);
      } else if (dt <= thisWeekEnd) {
        groups.dueThisWeek.push(item);
      } else if (dt <= nextWeekEnd) {
        groups.dueNextWeek.push(item);
      } else if (dt <= thisMonthEnd) {
        groups.dueThisMonth.push(item);
      } else {
        groups.later.push(item);
      }
    }

    return [
      { key: 'overdue', label: 'Overdue Targets', items: groups.overdue, isOverdue: true },
      { key: 'dueToday', label: 'Due Today', items: groups.dueToday },
      { key: 'dueTomorrow', label: 'Due Tomorrow', items: groups.dueTomorrow },
      { key: 'dueThisWeek', label: 'Due This Week', items: groups.dueThisWeek },
      { key: 'dueNextWeek', label: 'Due Next Week', items: groups.dueNextWeek },
      { key: 'dueThisMonth', label: 'Due This Month', items: groups.dueThisMonth },
      { key: 'later', label: 'Later Targets', items: groups.later },
    ];
  }, [goals, tasks, typeFilter, categoryFilter, priorityFilter, search]);

  const loading = goalsLoading || tasksLoading;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-6 w-6 text-indigo-500" />
            <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
              Upcoming Deadlines
            </h1>
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Chronological breakdown of goals and tasks categorized by urgency.
          </p>
        </div>

        <button className="btn-primary" onClick={() => openQuickAdd('task')}>
          <Plus className="h-4 w-4" />
          <span>New Target</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="clay-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted" />

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input !min-h-[36px] !w-auto !py-0 !text-xs"
          >
            <option value="all">All Targets</option>
            <option value="goal">Goals Only</option>
            <option value="task">Tasks Only</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input !min-h-[36px] !w-auto !py-0 !text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input !min-h-[36px] !w-auto !py-0 !text-xs"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search deadlines..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input !min-h-[36px] !pl-8 !text-xs"
          />
        </div>
      </div>

      {/* Loading */}
      {loading && <Spinner label="Loading deadlines..." />}

      {/* Groups */}
      {!loading && (
        <div className="space-y-6">
          {sections.map((section) => {
            if (section.items.length === 0) return null;
            return (
              <div key={section.key} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2
                    className={`text-xs font-bold uppercase tracking-wider ${
                      section.isOverdue ? 'text-red-500' : 'text-muted'
                    }`}
                  >
                    {section.label}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      section.isOverdue
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-subtle text-muted'
                    }`}
                  >
                    {section.items.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {section.items.map((item) => (
                    <div
                      key={item.id}
                      className={`clay-card-interactive flex flex-col justify-between p-4 sm:p-5 lg:flex-row lg:items-center gap-4 transition ${
                        section.isOverdue ? 'border-red-400/50 bg-red-500/[0.01]' : ''
                      }`}
                    >
                      {/* Left: Metadata */}
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
                            style={{ backgroundColor: item.categoryColor || '#6366f1' }}
                          >
                            {item.categoryName || 'General'}
                          </span>
                          <PriorityBadge priority={item.priority} />
                          <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-bold text-muted uppercase">
                            {item.type}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-ink">{item.title}</h3>
                        {item.description && (
                          <p className="text-xs leading-relaxed text-muted line-clamp-1">{item.description}</p>
                        )}

                        <div className="flex items-center gap-3 text-xs text-muted pt-1">
                          <span className="font-medium">
                            Deadline: {new Date(item.deadline).toLocaleDateString()} at{' '}
                            {new Date(item.deadline).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {item.type === 'goal' && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-ink">Progress: {item.progress}%</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right: Individual Digital Countdown */}
                      <div className="w-full lg:w-80 shrink-0">
                        <DigitalCountdown
                          deadline={item.deadline}
                          completed={item.completed}
                          size="sm"
                          timeZone={tz}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
