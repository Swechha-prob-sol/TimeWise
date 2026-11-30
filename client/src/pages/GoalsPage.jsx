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
    reload();
    notifyChanged();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
            My Goals & Targets
          </h1>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Track and master your short-term and long-term goals with independent digital countdowns.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-primary" onClick={() => openQuickAdd('goal')}>
            <Plus className="h-4 w-4" />
            <span>New Goal</span>
          </button>
        </div>
      </div>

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
            <button className="btn-primary mt-3" onClick={() => openQuickAdd('goal')}>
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
            return (
              <div
                key={goal.id}
                className={`clay-card-interactive relative flex flex-col justify-between p-4 sm:p-5 ${
                  goal.pinned ? 'ring-2 ring-indigo-500/40' : ''
                } ${isOverdue ? 'border-red-400/50 dark:border-red-500/40' : ''}`}
              >
                {/* Header */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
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
                      className="cursor-pointer text-base font-bold text-ink line-clamp-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                    >
                      {goal.title}
                    </h2>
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
                          : 'linear-gradient(90deg, rgb(var(--brand)), rgb(var(--lavender)))',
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
          {filteredGoals.map((goal) => (
            <div
              key={goal.id}
              className="clay-card-interactive flex flex-col justify-between p-3.5 sm:flex-row sm:items-center gap-3 transition"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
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
                      className={`cursor-pointer truncate text-sm font-semibold hover:text-indigo-600 dark:hover:text-indigo-400 ${
                        goal.status === 'completed' ? 'line-through text-muted' : 'text-ink'
                      }`}
                    >
                      {goal.title}
                    </h3>
                    <PriorityBadge priority={goal.priority} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    {goal.category_name && <span>{goal.category_name}</span>}
                    <span>•</span>
                    <span>Deadline: {new Date(goal.deadline_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Progress: {goal.progress}%</span>
                  </div>
                </div>
              </div>

              {/* Compact countdown & actions */}
              <div className="flex items-center gap-3 self-end sm:self-center">
                <div className="w-48 hidden md:block">
                  <DigitalCountdown
                    deadline={goal.deadline_at}
                    completed={goal.status === 'completed'}
                    completedAt={goal.completed_at}
                    size="sm"
                    showDeadline={false}
                    timeZone={tz}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleDuplicate(goal)}
                    className="btn-ghost !min-h-[32px] !w-8 !p-0"
                    title="Duplicate"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setEditingGoal(goal)}
                    className="btn-ghost !min-h-[32px] !w-8 !p-0"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(goal)}
                    className="btn-ghost !min-h-[32px] !w-8 !p-0 text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Goal Details Modal */}
      {viewingGoal && (
        <Modal open={true} onClose={() => setViewingGoal(null)} title={viewingGoal.title}>
          <div className="space-y-4">
            <DigitalCountdown
              deadline={viewingGoal.deadline_at}
              completed={viewingGoal.status === 'completed'}
              completedAt={viewingGoal.completed_at}
              size="md"
              timeZone={tz}
            />

            <div className="flex flex-wrap items-center gap-2">
              {viewingGoal.category_name && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm"
                  style={{ backgroundColor: viewingGoal.category_color || '#6366f1' }}
                >
                  {viewingGoal.category_name}
                </span>
              )}
              <PriorityBadge priority={viewingGoal.priority} />
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold text-muted capitalize">
                Status: {viewingGoal.status}
              </span>
            </div>

            {viewingGoal.description && (
              <div className="rounded-2xl border border-line/60 bg-subtle/50 p-3.5 text-xs leading-relaxed text-ink">
                <p className="font-bold text-muted mb-1">Description:</p>
                <p>{viewingGoal.description}</p>
              </div>
            )}

            {viewingGoal.notes && (
              <div className="rounded-2xl border border-line/60 bg-subtle/50 p-3.5 text-xs leading-relaxed text-ink">
                <p className="font-bold text-muted mb-1">Personal Notes:</p>
                <p className="whitespace-pre-wrap">{viewingGoal.notes}</p>
              </div>
            )}

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted">
                <span>Progress</span>
                <span className="font-bold text-ink">{viewingGoal.progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${viewingGoal.progress}%`,
                    background: 'linear-gradient(90deg, rgb(var(--brand)), rgb(var(--lavender)))',
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-ghost text-xs" onClick={() => setViewingGoal(null)}>
                Close
              </button>
              <button
                className="btn-primary text-xs"
                onClick={() => {
                  const g = viewingGoal;
                  setViewingGoal(null);
                  setEditingGoal(g);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Goal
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
  const [deadlineAt, setDeadlineAt] = useState(
    new Date(goal.deadline_at).toISOString().slice(0, 16),
  );
  const [progress, setProgress] = useState(goal.progress || 0);
  const [autoProgress, setAutoProgress] = useState(goal.auto_progress ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await goalApi.update(goal.id, {
        title,
        description,
        notes,
        category_id: categoryId ? Number(categoryId) : null,
        priority,
        deadline_at: new Date(deadlineAt).toISOString(),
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
    <Modal open={true} onClose={onClose} title="Edit Goal">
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

        <div>
          <label className="label">Deadline Date & Time</label>
          <input
            type="datetime-local"
            required
            value={deadlineAt}
            onChange={(e) => setDeadlineAt(e.target.value)}
            className="input"
          />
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
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
