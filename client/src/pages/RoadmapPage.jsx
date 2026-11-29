import { useState, useMemo } from 'react';
import {
  GitCommit,
  CheckCircle2,
  Circle,
  Plus,
  Clock,
  AlertTriangle,
  Flag,
  Trash2,
  Edit3,
  Calendar,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { goalApi, milestoneApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';

export default function RoadmapPage() {
  const { user } = useAuth();
  const { openQuickAdd, version, notifyChanged } = useQuickAdd();

  const tz = user.timezone;

  // Load all goals
  const { data: goalData, loading: goalsLoading, reload: reloadGoals } = useAsync(() => goalApi.list(), [version]);
  const goals = goalData?.goals || [];

  // Currently selected goal for roadmap view
  const [selectedGoalId, setSelectedGoalId] = useState(null);

  // Selected goal
  const activeGoal = useMemo(() => {
    if (!goals.length) return null;
    if (selectedGoalId) return goals.find((g) => g.id === selectedGoalId) || goals[0];
    return goals[0];
  }, [goals, selectedGoalId]);

  // Load milestones for selected goal
  const {
    data: milestoneData,
    loading: milestonesLoading,
    reload: reloadMilestones,
  } = useAsync(
    () => (activeGoal ? milestoneApi.listByGoal(activeGoal.id) : Promise.resolve({ milestones: [] })),
    [activeGoal?.id, version],
  );
  const milestones = milestoneData?.milestones || [];

  // Load all milestones to show overdue across all goals
  const { data: allMilestonesData, reload: reloadAllMilestones } = useAsync(
    () => milestoneApi.listAll(),
    [version],
  );
  const allMilestones = allMilestonesData?.milestones || [];

  const overdueMilestones = useMemo(() => {
    const now = new Date();
    return allMilestones.filter((m) => !m.completed && new Date(m.deadline_at) < now);
  }, [allMilestones]);

  // Milestone modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [viewOverdueOnly, setViewOverdueOnly] = useState(false);

  // Toggle milestone completion
  const handleToggleCompleted = async (m) => {
    await milestoneApi.update(m.id, { completed: !m.completed });
    reloadMilestones();
    reloadGoals();
    reloadAllMilestones();
    notifyChanged();
  };

  const handleDeleteMilestone = async (m) => {
    if (!window.confirm(`Delete milestone "${m.title}"?`)) return;
    await milestoneApi.remove(m.id);
    reloadMilestones();
    reloadGoals();
    reloadAllMilestones();
    notifyChanged();
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <GitCommit className="h-6 w-6 text-brand" />
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Milestone Roadmap</h1>
          </div>
          <p className="text-xs text-muted sm:text-sm">
            Deconstruct ambitious goals into manageable milestones with individual digital countdowns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {overdueMilestones.length > 0 && (
            <button
              onClick={() => setViewOverdueOnly(!viewOverdueOnly)}
              className={`btn-ghost !text-xs !h-9 ${
                viewOverdueOnly ? 'bg-red-500/10 text-red-500 font-semibold' : 'text-red-400'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              <span>{overdueMilestones.length} Overdue</span>
            </button>
          )}

          {activeGoal && !viewOverdueOnly && (
            <button className="btn-primary" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Add Milestone</span>
            </button>
          )}
        </div>
      </div>

      {/* Goal Selector Ribbon */}
      {!viewOverdueOnly && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {goals.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedGoalId(g.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                activeGoal?.id === g.id
                  ? 'bg-brand text-white shadow-sm dark:text-bg'
                  : 'card text-muted hover:text-ink'
              }`}
            >
              <span>{g.title}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                  activeGoal?.id === g.id ? 'bg-white/20 text-white dark:text-bg' : 'bg-subtle text-muted'
                }`}
              >
                {g.progress}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Loading state */}
      {goalsLoading && <Spinner label="Loading roadmap..." />}

      {/* Overdue Milestones View */}
      {viewOverdueOnly && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-red-500 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Overdue Milestones Across All Goals
            </h2>
            <button
              onClick={() => setViewOverdueOnly(false)}
              className="btn-ghost !text-xs !h-8"
            >
              Back to Roadmap
            </button>
          </div>

          <div className="space-y-3">
            {overdueMilestones.map((m) => (
              <div
                key={m.id}
                className="card flex flex-col md:flex-row md:items-center justify-between p-4 gap-3 border-red-500/50 bg-red-500/[0.02]"
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => handleToggleCompleted(m)}
                    className="mt-0.5 text-red-400 hover:text-emerald-500"
                  >
                    <Circle className="h-5 w-5" />
                  </button>
                  <div>
                    <p className="text-xs font-semibold text-muted uppercase tracking-wider">
                      Goal: {m.goal_title}
                    </p>
                    <p className="text-sm font-bold text-red-500">{m.title}</p>
                    {m.description && <p className="text-xs text-muted mt-0.5">{m.description}</p>}
                  </div>
                </div>

                <div className="w-full md:w-72 shrink-0">
                  <DigitalCountdown deadline={m.deadline_at} size="sm" timeZone={tz} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Goal Roadmap Timeline */}
      {!viewOverdueOnly && activeGoal && (
        <div className="space-y-6">
          {/* Active Goal Banner with Main Goal Digital Countdown */}
          <div className="card p-5 bg-gradient-to-br from-surface via-surface to-subtle/50">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: activeGoal.category_color || '#6366f1' }}
                  >
                    {activeGoal.category_name || 'Goal'}
                  </span>
                  <PriorityBadge priority={activeGoal.priority} />
                  {activeGoal.auto_progress && (
                    <span className="text-[10px] text-muted rounded-full bg-subtle px-2 py-0.5">
                      Auto Progress
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold text-ink sm:text-xl">{activeGoal.title}</h2>
                {activeGoal.description && (
                  <p className="text-xs text-muted max-w-xl">{activeGoal.description}</p>
                )}

                {/* Progress bar */}
                <div className="space-y-1.5 max-w-md pt-2">
                  <div className="flex justify-between text-xs text-muted">
                    <span>
                      Milestones Done: {milestones.filter((m) => m.completed).length} /{' '}
                      {milestones.length}
                    </span>
                    <span className="font-bold text-ink">{activeGoal.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full bg-brand rounded-full transition-all duration-500"
                      style={{ width: `${activeGoal.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Goal Countdown Clock */}
              <div className="w-full lg:w-96 shrink-0">
                <DigitalCountdown
                  deadline={activeGoal.deadline_at}
                  completed={activeGoal.status === 'completed'}
                  completedAt={activeGoal.completed_at}
                  size="md"
                  timeZone={tz}
                />
              </div>
            </div>
          </div>

          {/* Milestones Sequence Timeline */}
          {milestonesLoading && <Spinner label="Loading milestones..." />}

          {!milestonesLoading && milestones.length === 0 && (
            <div className="card p-8 text-center space-y-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand mx-auto">
                <Flag className="h-6 w-6" />
              </div>
              <p className="font-semibold text-ink">No milestones created yet</p>
              <p className="text-xs text-muted max-w-sm mx-auto">
                Break "{activeGoal.title}" down into stepping-stone milestones. Each milestone gets its own countdown clock!
              </p>
              <button className="btn-primary !text-xs" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-4 w-4" /> Add First Milestone
              </button>
            </div>
          )}

          {/* Visual Timeline Path */}
          <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-line">
            {milestones.map((m, idx) => {
              const isOverdue = !m.completed && new Date(m.deadline_at) < new Date();
              return (
                <div key={m.id} className="relative group">
                  {/* Timeline Node Point */}
                  <div
                    className={`absolute -left-6 sm:-left-8 top-4 flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                      m.completed
                        ? 'bg-emerald-500 text-white ring-4 ring-emerald-500/20'
                        : isOverdue
                        ? 'bg-red-500 text-white ring-4 ring-red-500/20'
                        : 'bg-surface border-2 border-brand text-brand ring-4 ring-brand/10'
                    }`}
                  >
                    {m.completed ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>

                  {/* Milestone Card */}
                  <div
                    className={`card p-4 transition-all hover:border-brand/40 ${
                      m.completed ? 'opacity-80 bg-subtle/30' : ''
                    } ${isOverdue ? 'border-red-500/40 bg-red-500/[0.01]' : ''}`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* Left: Info */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleCompleted(m)}
                            className={`transition ${
                              m.completed
                                ? 'text-emerald-500'
                                : 'text-muted hover:text-brand'
                            }`}
                          >
                            {m.completed ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>
                          <h3
                            className={`text-base font-semibold ${
                              m.completed ? 'line-through text-muted' : 'text-ink'
                            }`}
                          >
                            {m.title}
                          </h3>
                        </div>

                        {m.description && (
                          <p className="text-xs text-muted pl-7">{m.description}</p>
                        )}

                        <div className="flex items-center gap-3 pl-7 text-[11px] text-muted">
                          <span
                            className={`flex items-center gap-1 ${
                              isOverdue ? 'font-semibold text-red-500' : ''
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            Target: {new Date(m.deadline_at).toLocaleDateString()} at{' '}
                            {new Date(m.deadline_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {isOverdue && ' (Overdue)'}
                          </span>
                        </div>
                      </div>

                      {/* Right: Individual Milestone Digital Countdown */}
                      <div className="w-full md:w-72 shrink-0">
                        <DigitalCountdown
                          deadline={m.deadline_at}
                          completed={m.completed}
                          completedAt={m.completed_at}
                          size="sm"
                          timeZone={tz}
                        />
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 self-end md:self-center">
                        <button
                          onClick={() => setEditingMilestone(m)}
                          className="btn-ghost !h-8 !w-8 !p-0"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteMilestone(m)}
                          className="btn-ghost !h-8 !w-8 !p-0 text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Milestone Modal */}
      {addModalOpen && activeGoal && (
        <AddMilestoneModal
          goal={activeGoal}
          onClose={() => setAddModalOpen(false)}
          onSaved={() => {
            setAddModalOpen(false);
            reloadMilestones();
            reloadGoals();
            reloadAllMilestones();
            notifyChanged();
          }}
        />
      )}

      {/* Edit Milestone Modal */}
      {editingMilestone && (
        <EditMilestoneModal
          milestone={editingMilestone}
          onClose={() => setEditingMilestone(null)}
          onSaved={() => {
            setEditingMilestone(null);
            reloadMilestones();
            reloadGoals();
            reloadAllMilestones();
            notifyChanged();
          }}
        />
      )}
    </div>
  );
}

function AddMilestoneModal({ goal, onClose, onSaved }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadlineAt, setDeadlineAt] = useState(
    new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().slice(0, 16),
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await milestoneApi.create({
        goal_id: goal.id,
        title,
        description,
        deadline_at: new Date(deadlineAt).toISOString(),
      });
      onSaved();
    } catch (err) {
      alert('Error creating milestone: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title={`Add Milestone to "${goal.title}"`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Milestone Title</label>
          <input
            type="text"
            required
            placeholder="e.g. Complete Dataset Preprocessing"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="label">Milestone Deadline</label>
          <input
            type="datetime-local"
            required
            value={deadlineAt}
            onChange={(e) => setDeadlineAt(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="label">Description (Optional)</label>
          <textarea
            rows="2"
            placeholder="Describe what needs to be delivered for this milestone..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input !h-auto py-2"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Add Milestone'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditMilestoneModal({ milestone, onClose, onSaved }) {
  const [title, setTitle] = useState(milestone.title);
  const [description, setDescription] = useState(milestone.description || '');
  const [deadlineAt, setDeadlineAt] = useState(
    new Date(milestone.deadline_at).toISOString().slice(0, 16),
  );
  const [completed, setCompleted] = useState(milestone.completed);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await milestoneApi.update(milestone.id, {
        title,
        description,
        deadline_at: new Date(deadlineAt).toISOString(),
        completed,
      });
      onSaved();
    } catch (err) {
      alert('Error updating milestone: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title="Edit Milestone">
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

        <div>
          <label className="label">Deadline</label>
          <input
            type="datetime-local"
            required
            value={deadlineAt}
            onChange={(e) => setDeadlineAt(e.target.value)}
            className="input"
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

        <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="rounded text-brand"
          />
          Mark as completed
        </label>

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
