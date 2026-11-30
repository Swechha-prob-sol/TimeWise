import { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Search,
  Pin,
  Trash2,
  Edit3,
  ArrowRight,
  Target,
  CheckSquare,
  Sparkles,
  Link,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { noteApi, goalApi, taskApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { Modal } from '../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../components/ui/States.jsx';

export default function NotesPage() {
  const { user } = useAuth();
  const { openQuickAdd, version, notifyChanged } = useQuickAdd();

  const [search, setSearch] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Load notes
  const { data: noteData, loading, reload } = useAsync(
    () => noteApi.list(search ? `?search=${encodeURIComponent(search)}` : ''),
    [search, version],
  );
  const notes = noteData?.notes || [];

  // Load goals for association
  const { data: goalData } = useAsync(() => goalApi.list(), []);
  const goals = goalData?.goals || [];

  // Toggle pin
  const handleTogglePin = async (note) => {
    await noteApi.update(note.id, { pinned: !note.pinned });
    reload();
    notifyChanged();
  };

  const handleDelete = async (note) => {
    if (!window.confirm('Delete this note?')) return;
    await noteApi.remove(note.id);
    reload();
    notifyChanged();
  };

  // Convert note to task
  const handleConvertToTask = async (note) => {
    openQuickAdd('task', {
      title: note.title || note.body.slice(0, 40),
      description: note.body,
      goal_id: note.goal_id,
    });
  };

  // Convert note to goal
  const handleConvertToGoal = async (note) => {
    openQuickAdd('goal', {
      title: note.title || note.body.slice(0, 40),
      description: note.body,
    });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-indigo-500" />
            <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
              Notes & Quick Reminders
            </h1>
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Capture sudden ideas, link them to goals, and seamlessly convert them into active targets.
          </p>
        </div>

        <button className="btn-primary" onClick={() => setCreateModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Search */}
      <div className="clay-card flex items-center gap-3 p-3.5">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search notes and ideas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input !min-h-[36px] !pl-8 !text-xs"
          />
        </div>
        <p className="text-xs font-semibold text-muted whitespace-nowrap">
          {notes.length} note{notes.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Loading */}
      {loading && !noteData && <Spinner label="Loading notes..." />}

      {/* Empty State */}
      {!loading && notes.length === 0 && (
        <EmptyState
          title="No notes found"
          hint={search ? 'No notes match your search term.' : 'Write down your first note or idea!'}
          action={
            <button className="btn-primary mt-3" onClick={() => setCreateModalOpen(true)}>
              Create Note
            </button>
          }
        />
      )}

      {/* Notes Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((note) => (
          <div
            key={note.id}
            className={`clay-card-interactive relative flex flex-col justify-between p-4 sm:p-5 ${
              note.pinned ? 'ring-2 ring-indigo-500/40' : ''
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-ink line-clamp-1">{note.title || 'Untitled Note'}</h2>
                <button
                  onClick={() => handleTogglePin(note)}
                  className={`h-7 w-7 rounded-lg p-1.5 transition ${
                    note.pinned ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'text-muted hover:bg-subtle'
                  }`}
                  title={note.pinned ? 'Unpin' : 'Pin to top'}
                >
                  <Pin className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs text-ink/80 leading-relaxed whitespace-pre-wrap line-clamp-6">
                {note.body}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-line/50 space-y-2.5">
              {note.goal_title && (
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                  <Link className="h-3 w-3 text-indigo-500" />
                  <span className="truncate">Linked: {note.goal_title}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-muted">
                {/* Convert actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleConvertToTask(note)}
                    className="btn-ghost !min-h-[28px] !px-2 !text-[11px]"
                    title="Convert note into task"
                  >
                    <CheckSquare className="h-3 w-3 text-emerald-500" />
                    <span>To Task</span>
                  </button>
                  <button
                    onClick={() => handleConvertToGoal(note)}
                    className="btn-ghost !min-h-[28px] !px-2 !text-[11px]"
                    title="Convert note into goal"
                  >
                    <Target className="h-3 w-3 text-indigo-500" />
                    <span>To Goal</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingNote(note)}
                    className="btn-ghost !min-h-[28px] !w-7 !p-0"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(note)}
                    className="btn-ghost !min-h-[28px] !w-7 !p-0 text-red-400 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {createModalOpen && (
        <NoteEditorModal
          goals={goals}
          onClose={() => setCreateModalOpen(false)}
          onSaved={() => {
            setCreateModalOpen(false);
            reload();
            notifyChanged();
          }}
        />
      )}

      {/* Edit Modal */}
      {editingNote && (
        <NoteEditorModal
          initialNote={editingNote}
          goals={goals}
          onClose={() => setEditingNote(null)}
          onSaved={() => {
            setEditingNote(null);
            reload();
            notifyChanged();
          }}
        />
      )}
    </div>
  );
}

function NoteEditorModal({ initialNote, goals, onClose, onSaved }) {
  const [title, setTitle] = useState(initialNote?.title || '');
  const [body, setBody] = useState(initialNote?.body || '');
  const [goalId, setGoalId] = useState(initialNote?.goal_id || '');
  const [pinned, setPinned] = useState(initialNote?.pinned || false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (initialNote) {
        await noteApi.update(initialNote.id, {
          title,
          body,
          goal_id: goalId ? Number(goalId) : null,
          pinned,
        });
      } else {
        await noteApi.create({
          title,
          body,
          goal_id: goalId ? Number(goalId) : null,
          pinned,
        });
      }
      onSaved();
    } catch (err) {
      alert('Error saving note: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title={initialNote ? 'Edit Note' : 'Create Note'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            type="text"
            placeholder="e.g. Ideas for final evaluation..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="label">Note Content</label>
          <textarea
            rows="5"
            required
            placeholder="Write your thoughts, checklist, or reminders..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="input !h-auto py-2"
          />
        </div>

        <div>
          <label className="label">Link to Goal (Optional)</label>
          <select
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="input"
          >
            <option value="">No goal linked</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            className="rounded text-brand"
          />
          Pin note to top of list
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : initialNote ? 'Save Changes' : 'Create Note'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
