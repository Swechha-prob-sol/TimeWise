import { useState, useMemo } from 'react';
import {
  Pin,
  Clock,
  Filter,
  ArrowUpDown,
  LayoutGrid,
  List as ListIcon,
  Flame,
  AlertTriangle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { goalApi, categoryApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';
import { formatGoalDateRange, formatDeadline, getGoalCountdownDeadline } from '../utils/time.js';

export default function CountdownWallPage() {
  const { user } = useAuth();
  const { openQuickAdd, version, notifyChanged } = useQuickAdd();

  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('nearest'); // 'nearest' | 'priority' | 'progress' | 'urgent'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const tz = user.timezone;

  // Load goals
  const { data: goalData, loading, reload } = useAsync(() => goalApi.list(), [version]);
  const goals = goalData?.goals || [];

  // Load categories
  const { data: catData } = useAsync(() => categoryApi.list(), []);
  const categories = catData?.categories || [];

  // Priority weight map
  const priorityWeight = { critical: 4, high: 3, medium: 2, low: 1 };

  // Filter and sort
  const wallGoals = useMemo(() => {
    const list = goals.filter((g) => {
      if (categoryFilter && String(g.category_id) !== String(categoryFilter)) return false;
      if (priorityFilter && g.priority !== priorityFilter) return false;
      return true;
    });

    return list.sort((a, b) => {
      // Pinned goals always come first
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;

      if (sortBy === 'priority') {
        const diff = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
        if (diff !== 0) return diff;
      }
      if (sortBy === 'progress') {
        return a.progress - b.progress;
      }
      if (sortBy === 'urgent') {
        // Nearest active deadline first
        return new Date(getGoalCountdownDeadline(a, tz)) - new Date(getGoalCountdownDeadline(b, tz));
      }
      // default: nearest
      return new Date(getGoalCountdownDeadline(a, tz)) - new Date(getGoalCountdownDeadline(b, tz));
    });
  }, [goals, categoryFilter, priorityFilter, sortBy]);

  const handleTogglePin = async (goal) => {
    await goalApi.update(goal.id, { pinned: !goal.pinned });
    reload();
    notifyChanged();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl animate-pulse">🌸</span>
            <h1 className="bg-gradient-to-r from-rose-500 via-pink-500 to-indigo-500 bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-rose-400 dark:via-pink-400 dark:to-indigo-400 sm:text-2xl">
              Digital Countdown Wall
            </h1>
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Live cute cherry blossom digital clocks for every target. Every second counts toward your goals.
          </p>
        </div>

        <button className="clay-sakura rounded-2xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200 shadow-sm flex items-center gap-1.5" onClick={() => openQuickAdd('goal')}>
          <Plus className="h-4 w-4" />
          <span>New Target</span>
        </button>
      </div>

      {/* Control Bar: Filters, Sorting, View Switcher */}
      <div className="clay-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted" />
          <span className="text-xs font-semibold text-muted">Filter:</span>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input !min-h-[36px] !w-auto !py-0 !text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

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

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input !min-h-[36px] !w-auto !py-0 !text-xs"
            >
              <option value="nearest">Nearest Deadline</option>
              <option value="priority">Highest Priority</option>
              <option value="progress">Lowest Progress</option>
            </select>
          </div>

          <div className="flex rounded-xl border border-line bg-surface p-0.5 shadow-neu">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'grid' ? 'bg-subtle text-ink shadow-neu-inset' : 'text-muted hover:text-ink'}`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'list' ? 'bg-subtle text-ink shadow-neu-inset' : 'text-muted hover:text-ink'}`}
              aria-label="List view"
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && !goalData && <Spinner label="Firing up digital countdown clocks..." />}

      {/* Empty State */}
      {!loading && wallGoals.length === 0 && (
        <EmptyState
          title="Countdown Wall is empty"
          hint="Create a goal or target with a deadline to project its live digital clock here."
          action={
            <button className="btn-primary mt-3" onClick={() => openQuickAdd('goal')}>
              Create First Target
            </button>
          }
        />
      )}

      {/* Grid Mode: Modern Digital Watch Clocks */}
      {viewMode === 'grid' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallGoals.map((goal) => {
            const countdownDeadline = getGoalCountdownDeadline(goal, tz);
            const msLeft = new Date(countdownDeadline).getTime() - Date.now();
            const isVeryUrgent = goal.status === 'active' && msLeft > 0 && msLeft < 1000 * 60 * 60 * 24; // < 24h
            const isOverdue = goal.status !== 'completed' && msLeft <= 0;

            return (
              <div
                key={goal.id}
                className={`clay-card-interactive relative flex flex-col justify-between p-4 sm:p-5 ${
                  isVeryUrgent ? 'border-orange-500/80 shadow-[0_0_24px_rgba(249,115,22,0.25)]' : ''
                } ${isOverdue ? 'border-red-500/60' : ''} ${
                  goal.pinned ? 'ring-2 ring-indigo-500/40' : ''
                }`}
              >
                {/* Header Strip */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {goal.category_name && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
                          style={{ backgroundColor: goal.category_color || '#6366f1' }}
                        >
                          {goal.category_name}
                        </span>
                      )}
                      <PriorityBadge priority={goal.priority} />
                      {isVeryUrgent && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[10px] font-bold text-orange-400 animate-pulse">
                          <AlertTriangle className="h-3 w-3" /> Urgent
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleTogglePin(goal)}
                      className={`h-7 w-7 rounded-lg p-1.5 transition ${
                        goal.pinned ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'text-muted hover:bg-subtle'
                      }`}
                      title={goal.pinned ? 'Unpin' : 'Pin to top'}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-ink tracking-tight line-clamp-1">
                      {goal.title}
                    </h2>
                    {formatGoalDateRange(goal, tz) && (
                      <p className="mt-0.5 text-[11px] font-semibold text-rose-500">
                        {formatGoalDateRange(goal, tz)}
                      </p>
                    )}
                    {goal.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{goal.description}</p>
                    )}
                  </div>
                </div>

                {/* Digital Watch Countdown Body */}
                <div className="my-3">
                  <DigitalCountdown
                    deadline={countdownDeadline}
                    completed={goal.status === 'completed'}
                    completedAt={goal.completed_at}
                    size="md"
                    timeZone={tz}
                  />
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="font-medium">
                      {goal.milestone_total > 0
                        ? `${goal.milestone_done}/${goal.milestone_total} milestones completed`
                        : 'Goal Progress'}
                    </span>
                    <span className="font-bold text-ink">{goal.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${goal.progress}%`,
                        background: goal.progress === 100
                          ? 'rgb(16 185 129)'
                          : 'linear-gradient(90deg, rgb(var(--brand)), rgb(var(--lavender)))',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List Mode */}
      {viewMode === 'list' && (
        <div className="space-y-3">
          {wallGoals.map((goal) => (
            <div
              key={goal.id}
              className={`clay-card-interactive flex flex-col md:flex-row md:items-center justify-between p-4 gap-4 transition ${
                goal.pinned ? 'ring-2 ring-indigo-500/30' : ''
              }`}
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-ink">{goal.title}</h3>
                  <PriorityBadge priority={goal.priority} />
                  {goal.category_name && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
                      style={{ backgroundColor: goal.category_color || '#6366f1' }}
                    >
                      {goal.category_name}
                    </span>
                  )}
                </div>
                {goal.description && (
                  <p className="text-xs text-muted line-clamp-1">{goal.description}</p>
                )}
                <div className="flex items-center gap-3 text-xs text-muted pt-1">
                  <span>Progress: {goal.progress}%</span>
                  {formatGoalDateRange(goal, tz) && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-rose-500">{formatGoalDateRange(goal, tz)}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>Deadline: {formatDeadline(getGoalCountdownDeadline(goal, tz), tz)}</span>
                </div>
              </div>

              <div className="w-full md:w-80 shrink-0">
                <DigitalCountdown
                  deadline={getGoalCountdownDeadline(goal, tz)}
                  completed={goal.status === 'completed'}
                  completedAt={goal.completed_at}
                  size="sm"
                  timeZone={tz}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
