import { useState, useMemo } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  AlertTriangle,
  Repeat,
  Trash2,
  Edit3,
  Search,
  Filter,
  PlayCircle,
  ArrowRight,
  ListFilter,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { taskApi, categoryApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';

export default function TasksPage() {
  const { user } = useAuth();
  const { openQuickAdd, version, notifyChanged } = useQuickAdd();

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Editing state
  const [editingTask, setEditingTask] = useState(null);

  // Load tasks
  const { data: taskData, loading, reload } = useAsync(() => taskApi.list(), [version]);
  const tasks = taskData?.tasks || [];

  // Load categories
  const { data: catData } = useAsync(() => categoryApi.list(), []);
  const categories = catData?.categories || [];

  // Segregate tasks
  const now = new Date();
  const segregated = useMemo(() => {
    const res = {
      pending: [],
      in_progress: [],
      completed: [],
      overdue: [],
    };

    for (const t of tasks) {
      const isOverdue = t.status !== 'completed' && new Date(t.due_at) < now;
      if (isOverdue) {
        res.overdue.push(t);
      } else if (t.status === 'completed') {
        res.completed.push(t);
      } else if (t.status === 'in_progress') {
        res.in_progress.push(t);
      } else {
        res.pending.push(t);
      }
    }
    return res;
  }, [tasks]);

  // Filtered tasks based on activeTab, search, category, priority
  const displayTasks = useMemo(() => {
    let list = [];
    if (activeTab === 'all') {
      list = tasks;
    } else {
      list = segregated[activeTab] || [];
    }

    return list.filter((t) => {
      if (categoryFilter && String(t.category_id) !== String(categoryFilter)) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description && t.description.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [tasks, segregated, activeTab, categoryFilter, priorityFilter, search]);

  // Actions
  const handleToggleStatus = async (task) => {
    let nextStatus = 'completed';
    if (task.status === 'completed') {
      nextStatus = 'pending';
    }
    await taskApi.update(task.id, { status: nextStatus });
    reload();
    notifyChanged();
  };

  const handleSetInProgress = async (task) => {
    const nextStatus = task.status === 'in_progress' ? 'pending' : 'in_progress';
    await taskApi.update(task.id, { status: nextStatus });
    reload();
    notifyChanged();
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    await taskApi.remove(task.id);
    reload();
    notifyChanged();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
            Daily Task Manager
          </h1>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Organize daily to-dos, recurring schedules, and keep your productivity streak alive.
          </p>
        </div>
        <button className="btn-primary" onClick={() => openQuickAdd('task')}>
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Status Counters Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          onClick={() => setActiveTab('pending')}
          className={`clay-card-interactive flex items-center justify-between p-4 text-left ${
            activeTab === 'pending' ? 'ring-2 ring-indigo-500' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-muted">Pending</p>
            <p className="text-2xl font-bold text-ink">{segregated.pending.length}</p>
          </div>
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-500 dark:bg-indigo-900/30">
            <Circle className="h-5 w-5" />
          </div>
        </button>

        <button
          onClick={() => setActiveTab('in_progress')}
          className={`clay-card-interactive flex items-center justify-between p-4 text-left ${
            activeTab === 'in_progress' ? 'ring-2 ring-amber-500' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-muted">In Progress</p>
            <p className="text-2xl font-bold text-amber-500">{segregated.in_progress.length}</p>
          </div>
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-900/30">
            <PlayCircle className="h-5 w-5" />
          </div>
        </button>

        <button
          onClick={() => setActiveTab('overdue')}
          className={`clay-card-interactive flex items-center justify-between p-4 text-left ${
            activeTab === 'overdue' ? 'ring-2 ring-red-500' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-muted">Overdue</p>
            <p className="text-2xl font-bold text-red-500">{segregated.overdue.length}</p>
          </div>
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-500 dark:bg-red-900/30">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          className={`clay-card-interactive flex items-center justify-between p-4 text-left ${
            activeTab === 'completed' ? 'ring-2 ring-emerald-500' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-muted">Completed</p>
            <p className="text-2xl font-bold text-emerald-500">{segregated.completed.length}</p>
          </div>
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-500 dark:bg-emerald-900/30">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="clay-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Tabs */}
        <div className="flex overflow-x-auto rounded-xl bg-subtle/80 p-1 text-xs font-medium">
          {['all', 'pending', 'in_progress', 'overdue', 'completed'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3 py-1.5 capitalize transition whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-surface text-ink shadow-neu font-bold'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Secondary filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[140px] flex-1 sm:w-48 sm:flex-initial">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search tasks..."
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
        </div>
      </div>

      {/* Loading */}
      {loading && !taskData && <Spinner label="Loading daily tasks..." />}

      {/* Empty state */}
      {!loading && displayTasks.length === 0 && (
        <EmptyState
          title="No tasks in this view"
          hint={
            search || categoryFilter || priorityFilter
              ? 'Try adjusting your search query or filters.'
              : 'Add your tasks for today and check them off to build your streak!'
          }
          action={
            <button className="btn-primary mt-3" onClick={() => openQuickAdd('task')}>
              Add Task
            </button>
          }
        />
      )}

      {/* Task List Items */}
      <div className="space-y-2.5">
        {displayTasks.map((task) => {
          const isOverdue = task.status !== 'completed' && new Date(task.due_at) < now;
          return (
            <div
              key={task.id}
              className={`clay-card-interactive flex flex-col justify-between p-4 sm:flex-row sm:items-center gap-3 transition ${
                isOverdue ? 'border-red-400/50 bg-red-500/[0.02]' : ''
              } ${task.status === 'completed' ? 'opacity-75' : ''}`}
            >
              {/* Left: checkbox & details */}
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  onClick={() => handleToggleStatus(task)}
                  className={`mt-0.5 shrink-0 transition ${
                    task.status === 'completed'
                      ? 'text-emerald-500'
                      : 'text-muted hover:text-indigo-600'
                  }`}
                  aria-label="Toggle completed"
                >
                  {task.status === 'completed' ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        task.status === 'completed'
                          ? 'line-through text-muted opacity-60'
                          : isOverdue
                          ? 'text-red-500'
                          : 'text-ink'
                      }`}
                    >
                      {task.title}
                    </span>
                    <PriorityBadge priority={task.priority} />
                    {task.recurrence_type && task.recurrence_type !== 'none' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold text-muted">
                        <Repeat className="h-3 w-3" />
                        <span className="capitalize">{task.recurrence_type}</span>
                      </span>
                    )}
                    {task.status === 'in_progress' && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-500">
                        In Progress
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-1 line-clamp-1 text-xs text-muted">{task.description}</p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    {task.category_name && (
                      <span className="flex items-center gap-1 font-medium">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: task.category_color || '#6366f1' }}
                        />
                        {task.category_name}
                      </span>
                    )}
                    <span>•</span>
                    <span
                      className={`flex items-center gap-1 font-medium ${
                        isOverdue ? 'font-bold text-red-500' : ''
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {new Date(task.due_at).toLocaleDateString()} at{' '}
                      {new Date(task.due_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {isOverdue && ' (Overdue)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: action buttons */}
              <div className="flex items-center gap-1 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 border-line/50">
                {task.status !== 'completed' && (
                  <button
                    onClick={() => handleSetInProgress(task)}
                    className={`btn-ghost !min-h-[30px] !px-2 !text-xs ${
                      task.status === 'in_progress' ? 'text-amber-500 font-bold' : ''
                    }`}
                    title="Toggle In-Progress"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {task.status === 'in_progress' ? 'In Progress' : 'Start'}
                    </span>
                  </button>
                )}

                <button
                  onClick={() => setEditingTask(task)}
                  className="btn-ghost !min-h-[30px] !w-8 !p-0"
                  title="Edit task"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(task)}
                  className="btn-ghost !min-h-[30px] !w-8 !p-0 text-red-400 hover:text-red-500"
                  title="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          task={editingTask}
          categories={categories}
          onClose={() => setEditingTask(null)}
          onSaved={() => {
            setEditingTask(null);
            reload();
            notifyChanged();
          }}
        />
      )}
    </div>
  );
}

function EditTaskModal({ task, categories, onClose, onSaved }) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [notes, setNotes] = useState(task.notes || '');
  const [categoryId, setCategoryId] = useState(task.category_id || '');
  const [priority, setPriority] = useState(task.priority || 'medium');
  const [dueAt, setDueAt] = useState(new Date(task.due_at).toISOString().slice(0, 16));
  const [status, setStatus] = useState(task.status || 'pending');
  const [recurrenceType, setRecurrenceType] = useState(task.recurrence_type || 'none');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await taskApi.update(task.id, {
        title,
        description,
        notes,
        category_id: categoryId ? Number(categoryId) : null,
        priority,
        due_at: new Date(dueAt).toISOString(),
        status,
        recurrence_type: recurrenceType,
      });
      onSaved();
    } catch (err) {
      alert('Error updating task: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title="Edit Task">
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Due Date & Time</label>
            <input
              type="datetime-local"
              required
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Recurrence</label>
          <select
            value={recurrenceType}
            onChange={(e) => setRecurrenceType(e.target.value)}
            className="input"
          >
            <option value="none">Does not repeat</option>
            <option value="daily">Repeats Daily</option>
            <option value="weekly">Repeats Weekly</option>
            <option value="monthly">Repeats Monthly</option>
            <option value="custom">Custom Recurrence</option>
          </select>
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
            rows="2"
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
