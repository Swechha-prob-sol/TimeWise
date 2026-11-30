import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Pin,
  Pause,
  Play,
  CheckCircle2,
  Copy,
  Trash2,
  Edit3,
  Calendar,
  Layers,
  LayoutGrid,
  List as ListIcon,
  Clock,
  Sparkles,
  ExternalLink,
  CheckSquare,
  Square,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { goalApi, categoryApi, milestoneApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';

export default function GoalsPage() {
  const { user } = useAuth();
  const { openQuickAdd, version, notifyChanged } = useQuickAdd();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Multi-select batch delete & Delete All modal
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteAllModalOpen, setDeleteAllModalOpen] = useState(false);

  // Selected goal for detailed view / editing
  const [editingGoal, setEditingGoal] = useState(null);
  const [viewingGoal, setViewingGoal] = useState(null);

  const tz = user.timezone;

  // Load goals
  const { data: goalData, loading, reload } = useAsync(() => goalApi.list(), [version]);
  const goals = goalData?.goals || [];

  // Load categories
  const { data: catData } = useAsync(() => categoryApi.list(), []);
  const categories = catData?.categories || [];

  // Filtered and sorted goals
  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      const isOverdue = g.status !== 'completed' && new Date(g.deadline_at) < new Date();
      if (statusFilter === 'active' && (g.status !== 'active' || isOverdue)) return false;
      if (statusFilter === 'completed' && g.status !== 'completed') return false;
      if (statusFilter === 'paused' && g.status !== 'paused') return false;
      if (statusFilter === 'overdue' && (!isOverdue || g.status === 'completed')) return false;

      if (categoryFilter && String(g.category_id) !== String(categoryFilter)) return false;
      if (priorityFilter && g.priority !== priorityFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          (g.description && g.description.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [goals, statusFilter, categoryFilter, priorityFilter, search]);

  // Actions
  const handleTogglePin = async (goal) => {
    await goalApi.update(goal.id, { pinned: !goal.pinned });
    reload();
    notifyChanged();
  };

  const handleTogglePause = async (goal) => {
    const nextStatus = goal.status === 'paused' ? 'active' : 'paused';
    await goalApi.update(goal.id, { status: nextStatus });
    reload();
    notifyChanged();
  };

  const handleMarkCompleted = async (goal) => {
    const nextStatus = goal.status === 'completed' ? 'active' : 'completed';
    await goalApi.update(goal.id, { status: nextStatus });
    reload();
    notifyChanged();
  };

  const handleDuplicate = async (goal) => {
    await goalApi.duplicate(goal.id);
    reload();
    notifyChanged();
  };

  const handleDelete = async (goal) => {
    if (!window.confirm(`Are you sure you want to delete goal "${goal.title}"?`)) return;
    await goalApi.remove(goal.id);
    setSelectedIds((prev) => prev.filter((id) => id !== goal.id));
    reload();
    notifyChanged();
  };

  // Multi-select batch handlers
  const toggleSelectGoal = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (selectedIds.length === filteredGoals.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredGoals.map((g) => g.id));
    }
  };

  const handleBatchDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected goal(s)?`)) return;
    try {
      await goalApi.bulkRemove(selectedIds);
      setSelectedIds([]);
      reload();
      notifyChanged();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteAllGoals = async () => {
    try {
      await goalApi.removeAll();
      setSelectedIds([]);
      setDeleteAllModalOpen(false);
      reload();
      notifyChanged();
    } catch (err) {
      alert(err.message);
    }
  };

  const formatDateRange = (startDate, deadlineAt) => {
    if (!deadlineAt) return null;
    const end = new Date(deadlineAt);
    const endStr = end.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    if (!startDate) return endStr;
    const start = new Date(startDate);
    const startStr = start.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    return `${startStr} – ${endStr}`;
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌸</span>
            <h1 className="bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-rose-400 dark:via-pink-400 dark:to-indigo-400 sm:text-2xl">
              My Goals & Targets
            </h1>
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Track and master your goals with date ranges, batch actions, and independent digital watches.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {goals.length > 0 && (
            <button
              type="button"
              onClick={() => setDeleteAllModalOpen(true)}
              className="btn-outline text-red-500 hover:text-red-600 hover:border-red-300 rounded-2xl px-3 py-2 text-xs font-bold"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete All Goals</span>
            </button>
          )}
          <button className="clay-sakura rounded-2xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200 shadow-sm" onClick={() => openQuickAdd('goal')}>
            <Plus className="h-4 w-4" />
            <span>New Goal</span>
          </button>
        </div>
      </div>

      {/* Multi-select Batch Action Floating Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-20 flex items-center justify-between rounded-2xl border border-rose-300/80 bg-rose-50/95 px-4 py-2.5 shadow-lg backdrop-blur-md dark:border-rose-900/50 dark:bg-rose-950/90">
          <div className="flex items-center gap-3">
            <CheckSquare className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <span className="text-xs font-bold text-rose-950 dark:text-rose-200">
              {selectedIds.length} goal{selectedIds.length > 1 ? 's' : ''} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="btn-ghost !min-h-[30px] !px-3 !text-xs"
            >
              Deselect All
            </button>
            <button
              type="button"
              onClick={handleBatchDelete}
              className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Selected</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="clay-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Status Tabs */}
        <div className="flex overflow-x-auto rounded-xl bg-subtle/80 p-1 text-xs font-medium">
          {['all', 'active', 'paused', 'completed', 'overdue'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 capitalize transition whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-surface text-ink shadow-neu font-bold'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Secondary filters & search */}
        <div className="flex flex-wrap items-center gap-2">
          {filteredGoals.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="btn-ghost flex items-center gap-1.5 !min-h-[36px] !px-2.5 !text-xs font-semibold"
              title="Select / Deselect all visible goals"
            >
              {selectedIds.length === filteredGoals.length && filteredGoals.length > 0 ? (
                <CheckSquare className="h-4 w-4 text-rose-500" />
              ) : (
                <Square className="h-4 w-4 text-muted" />
              )}
              <span>Select All</span>
            </button>
          )}

          <div className="relative min-w-[140px] flex-1 sm:w-48 sm:flex-initial">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search goals..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input !min-h-[36px] !pl-8 !text-xs"
            />
          </div>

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

          {/* View switcher */}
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

      {/* Loading state */}
      {loading && !goalData && <Spinner label="Loading goals..." />}

      {/* Empty State */}
      {!loading && filteredGoals.length === 0 && (
        <EmptyState
          title="No goals found"
          hint={
            search || statusFilter !== 'all' || categoryFilter
              ? 'Try adjusting your filters or search terms.'
              : 'Create your first goal to unlock the digital watch countdown!'
          }
          action={
            <button className="clay-sakura rounded-2xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200 mt-3" onClick={() => openQuickAdd('goal')}>
              Create Goal
            </button>
          }
        />
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGoals.map((goal) => {
            const isOverdue = goal.status !== 'completed' && new Date(goal.deadline_at) < new Date();
            const isSelected = selectedIds.includes(goal.id);

            return (
              <div
                key={goal.id}
                className={`clay-card-interactive relative flex flex-col justify-between p-4 sm:p-5 transition ${
                  isSelected ? 'ring-2 ring-rose-500 bg-rose-50/20' : ''
                } ${goal.pinned ? 'ring-2 ring-indigo-500/40' : ''} ${isOverdue ? 'border-red-400/50 dark:border-red-500/40' : ''}`}
              >
                {/* Header */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectGoal(goal.id)}
                        className="p-0.5 text-muted hover:text-rose-600"
                        title={isSelected ? 'Deselect' : 'Select'}
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-rose-500" />
                        ) : (
                          <Square className="h-4 w-4 text-muted" />
                        )}
                      </button>
                      {goal.category_name && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
                          style={{ backgroundColor: goal.category_color || '#6366f1' }}
                        >
                          {goal.category_name}
                        </span>
                      )}
                      <PriorityBadge priority={goal.priority} />
                      {goal.status === 'paused' && (
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                          Paused
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleTogglePin(goal)}
                      className={`h-7 w-7 rounded-lg p-1.5 transition ${
                        goal.pinned ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'text-muted hover:bg-subtle'
                      }`}
                      title={goal.pinned ? 'Unpin goal' : 'Pin goal to top'}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <h2
                      onClick={() => setViewingGoal(goal)}
                      className="cursor-pointer text-base font-bold text-ink line-clamp-1 hover:text-rose-600 dark:hover:text-rose-400 transition"
                    >
                      {goal.title}
                    </h2>
                    {/* Date Range Badge & Full Day Indicator */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDateRange(goal.start_date, goal.deadline_at)}</span>
                      </div>
                      {(!goal.deadline_at || goal.deadline_at.includes('23:59:00') || goal.deadline_at.includes('23:59:59') || goal.deadline_at.includes('00:00:00') || goal.start_date) && (
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.2 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                          Full Day
                        </span>
                      )}
                    </div>
                    {goal.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{goal.description}</p>
                    )}
                  </div>
                </div>

                {/* Digital Watch Countdown */}
                <div className="my-3">
                  <DigitalCountdown
                    deadline={goal.deadline_at}
                    completed={goal.status === 'completed'}
                    completedAt={goal.completed_at}
                    size="sm"
                    timeZone={tz}
                  />
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="font-medium">
                      {goal.milestone_total > 0
                        ? `${goal.milestone_done}/${goal.milestone_total} milestones`
                        : 'Progress'}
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
                          : 'linear-gradient(90deg, #fb7185, #f43f5e)',
                      }}
                    />
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="mt-3.5 flex items-center justify-between border-t border-line/50 pt-2.5 text-xs text-muted">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMarkCompleted(goal)}
                      className={`btn-ghost !min-h-[28px] !px-2 !text-xs ${
                        goal.status === 'completed' ? 'text-emerald-500 font-bold' : ''
                      }`}
                      title="Toggle completion"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{goal.status === 'completed' ? 'Done' : 'Complete'}</span>
                    </button>
                    <button
                      onClick={() => handleTogglePause(goal)}
                      className="btn-ghost !min-h-[28px] !px-2 !text-xs"
                      title={goal.status === 'paused' ? 'Resume goal' : 'Pause goal'}
                    >
                      {goal.status === 'paused' ? (
                        <>
                          <Play className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDuplicate(goal)}
                      className="btn-ghost !min-h-[28px] !w-7 !p-0"
                      title="Duplicate goal"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingGoal(goal)}
                      className="btn-ghost !min-h-[28px] !w-7 !p-0"
                      title="Edit goal"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(goal)}
                      className="btn-ghost !min-h-[28px] !w-7 !p-0 text-red-400 hover:text-red-500"
                      title="Delete goal"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="space-y-2.5">
          {filteredGoals.map((goal) => {
            const isSelected = selectedIds.includes(goal.id);
            return (
              <div
                key={goal.id}
                className={`clay-card-interactive flex flex-col justify-between p-3.5 sm:flex-row sm:items-center gap-3 transition ${
                  isSelected ? 'ring-2 ring-rose-500 bg-rose-50/20' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleSelectGoal(goal.id)}
                    className="p-0.5 text-muted hover:text-rose-600"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4 text-rose-500" />
                    ) : (
                      <Square className="h-4 w-4 text-muted" />
                    )}
                  </button>
                  <button
                    onClick={() => handleMarkCompleted(goal)}
                    className={`shrink-0 transition ${goal.status === 'completed' ? 'text-emerald-500' : 'text-muted hover:text-ink'}`}
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3
                        onClick={() => setViewingGoal(goal)}
                        className={`cursor-pointer truncate text-sm font-semibold hover:text-rose-600 dark:hover:text-rose-400 ${
                          goal.status === 'completed' ? 'line-through text-muted' : 'text-ink'
                        }`}
                      >
                        {goal.title}
                      </h3>
                      {goal.category_name && (
                        <span
                          className="rounded-full px-2 py-0.2 text-[9px] font-bold text-white shadow-xs"
                          style={{ backgroundColor: goal.category_color || '#6366f1' }}
                        >
                          {goal.category_name}
                        </span>
                      )}
                      <PriorityBadge priority={goal.priority} />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        <Calendar className="h-3 w-3" />
                        {formatDateRange(goal.start_date, goal.deadline_at)}
                      </span>
                      {(!goal.deadline_at || goal.deadline_at.includes('23:59:00') || goal.deadline_at.includes('23:59:59') || goal.deadline_at.includes('00:00:00') || goal.start_date) && (
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.2 text-[9px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                          Full Day
                        </span>
                      )}
                      <span>•</span>
                      <span>{goal.progress}% done</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => setEditingGoal(goal)}
                    className="btn-ghost !min-h-[28px] !w-7 !p-0"
                    title="Edit goal"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(goal)}
                    className="btn-ghost !min-h-[28px] !w-7 !p-0 text-red-400 hover:text-red-500"
                    title="Delete goal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete All Confirmation Modal */}
      {deleteAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface border border-red-300 p-6 shadow-pop dark:border-red-900/50">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold text-ink">Delete All Goals?</h3>
            </div>
            <p className="mt-3 text-xs text-muted leading-relaxed">
              This will permanently delete all <strong>{goals.length}</strong> goal(s) in your TimeWise account.
              Your tasks, calendar events, and notes will NOT be affected.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteAllModalOpen(false)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAllGoals}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
              >
                Yes, Delete All {goals.length} Goals
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Goal View Modal */}
      {viewingGoal && (
        <Modal open={true} onClose={() => setViewingGoal(null)} title={viewingGoal.title}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {viewingGoal.category_name && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: viewingGoal.category_color || '#6366f1' }}
                >
                  {viewingGoal.category_name}
                </span>
              )}
              <PriorityBadge priority={viewingGoal.priority} />
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold text-muted capitalize">
                {viewingGoal.status}
              </span>
            </div>

            <div className="rounded-xl bg-subtle/50 p-3 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                <Calendar className="h-3.5 w-3.5" />
                <span>Date Range: {formatDateRange(viewingGoal.start_date, viewingGoal.deadline_at)}</span>
              </div>
            </div>

            {viewingGoal.description && (
              <div>
                <h4 className="text-xs font-bold text-muted uppercase">Description</h4>
                <p className="mt-1 text-xs leading-relaxed text-ink">{viewingGoal.description}</p>
              </div>
            )}

            {viewingGoal.notes && (
              <div>
                <h4 className="text-xs font-bold text-muted uppercase">Personal Notes</h4>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-ink">{viewingGoal.notes}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted">
                <span>Progress</span>
                <span className="font-bold text-ink">{viewingGoal.progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${viewingGoal.progress}%`,
                    background: 'linear-gradient(90deg, #fb7185, #f43f5e)',
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-ghost text-xs" onClick={() => setViewingGoal(null)}>
                Close
              </button>
              <button
                className="clay-sakura rounded-xl px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-200"
                onClick={() => {
                  const g = viewingGoal;
                  setViewingGoal(null);
                  setEditingGoal(g);
                }}
              >
                <Edit3 className="h-3.5 w-3.5 inline mr-1" /> Edit Goal
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Goal Modal */}
      {editingGoal && (
        <EditGoalModal
          goal={editingGoal}
          categories={categories}
          onClose={() => setEditingGoal(null)}
          onSaved={() => {
            setEditingGoal(null);
            reload();
            notifyChanged();
          }}
        />
      )}
    </div>
  );
}

function EditGoalModal({ goal, categories, onClose, onSaved }) {
  const [title, setTitle] = useState(goal.title);
  const [description, setDescription] = useState(goal.description || '');
  const [notes, setNotes] = useState(goal.notes || '');
  const [categoryId, setCategoryId] = useState(goal.category_id || '');
  const [priority, setPriority] = useState(goal.priority || 'medium');

  // Detect whether existing deadline is Full Day (e.g. 23:59:00 or untimed) or specific time
  const initialIsFullDay = !goal.deadline_at || goal.deadline_at.includes('23:59:00') || goal.deadline_at.includes('23:59:59') || goal.deadline_at.includes('00:00:00');
  const [timingMode, setTimingMode] = useState(initialIsFullDay ? 'ALL_DAY' : 'SPECIFIC_TIME');

  const [startDate, setStartDate] = useState(
    goal.start_date ? new Date(goal.start_date).toISOString().slice(0, 10) : ''
  );
  const [endDate, setEndDate] = useState(
    goal.end_date ? new Date(goal.end_date).toISOString().slice(0, 10) : (goal.deadline_at ? new Date(goal.deadline_at).toISOString().slice(0, 10) : '')
  );

  const [specificTime, setSpecificTime] = useState(() => {
    if (!initialIsFullDay && goal.deadline_at) {
      const d = new Date(goal.deadline_at);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    return '12:00';
  });

  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const [progress, setProgress] = useState(goal.progress || 0);
  const [autoProgress, setAutoProgress] = useState(goal.auto_progress ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const effectiveEndDate = endDate || startDate;
      let effectiveDeadlineAt;

      if (timingMode === 'ALL_DAY') {
        effectiveDeadlineAt = new Date(`${effectiveEndDate}T23:59:59.000Z`).toISOString();
      } else if (timingMode === 'SPECIFIC_TIME') {
        effectiveDeadlineAt = new Date(`${effectiveEndDate}T${specificTime}:00`).toISOString();
      } else {
        effectiveDeadlineAt = new Date(`${effectiveEndDate}T${endTime}:00`).toISOString();
      }

      await goalApi.update(goal.id, {
        title,
        description,
        notes,
        category_id: categoryId ? Number(categoryId) : null,
        priority,
        start_date: startDate || null,
        end_date: effectiveEndDate || null,
        deadline_at: effectiveDeadlineAt,
        progress: Number(progress),
        auto_progress: autoProgress,
      });
      onSaved();
    } catch (err) {
      alert('Error updating goal: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title="🌸 Edit Goal">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input"
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="input"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        {/* Timing Selector: Full Day (default), Specific Time, Start Time - End Time */}
        <div className="rounded-2xl border border-rose-200/70 bg-rose-50/50 p-3.5 dark:border-rose-900/30 dark:bg-rose-950/20">
          <label className="label mb-2 text-rose-700 dark:text-rose-300 font-bold">
            🌸 Timing Mode
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ALL_DAY', label: 'Full Day (Default)' },
              { id: 'SPECIFIC_TIME', label: 'Specific Time' },
              { id: 'RANGE', label: 'Start Time – End Time' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTimingMode(mode.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  timingMode === mode.id
                    ? 'clay-sakura text-rose-700 dark:text-rose-200 shadow-sm'
                    : 'bg-surface text-muted hover:text-ink'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label text-xs">End Date / Deadline Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input"
              />
            </div>

            {timingMode === 'SPECIFIC_TIME' && (
              <div className="sm:col-span-2">
                <label className="label text-xs">Specific Time</label>
                <input
                  type="time"
                  value={specificTime}
                  onChange={(e) => setSpecificTime(e.target.value)}
                  className="input"
                />
              </div>
            )}

            {timingMode === 'RANGE' && (
              <>
                <div>
                  <label className="label text-xs">Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label text-xs">End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="input"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="label mb-0">Progress Percentage ({progress}%)</label>
            <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={autoProgress}
                onChange={(e) => setAutoProgress(e.target.checked)}
                className="rounded text-brand"
              />
              Auto-calculate from milestones
            </label>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            disabled={autoProgress}
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            className="w-full accent-brand disabled:opacity-40"
          />
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            rows="2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input !h-auto py-2"
          />
        </div>

        <div>
          <label className="label">Personal Notes</label>
          <textarea
            rows="3"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input !h-auto py-2"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="clay-sakura rounded-xl px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-200">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
