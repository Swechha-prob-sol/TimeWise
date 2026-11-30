import { useState } from 'react';
import { X, Check, Eye, EyeOff, GripVertical, Sparkles } from 'lucide-react';
import { aiToolsApi } from '../../services/api.js';

export default function SidebarCustomizerModal({ aiTools, onClose, onSaved }) {
  const [tools, setTools] = useState(() => aiTools.map((t) => ({ ...t, visible: true })));
  const [saving, setSaving] = useState(false);

  const toggleVisibility = (id) => {
    setTools((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const hiddenIds = tools.filter((t) => !t.visible).map((t) => String(t.id));
      await aiToolsApi.saveSidebarPreferences({
        custom_order: tools.map((t) => String(t.id)),
        hidden_items: hiddenIds,
      });
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-surface border border-rose-200/50 p-6 shadow-pop dark:border-rose-900/30">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌸</span>
            <h3 className="text-base font-bold text-ink">Customize AI Tools in Sidebar</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1 text-muted hover:text-ink hover:bg-subtle"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-muted">
          Reorder or toggle which AI tools appear on your sidebar for fast one-click quota checks.
        </p>

        <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-1">
          {tools.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted">
              No AI tools added yet. Use "Add Antigravity" or "Add Cursor" in quick add!
            </div>
          ) : (
            tools.map((tool) => (
              <div
                key={tool.id}
                className="flex items-center justify-between rounded-2xl border border-line/60 bg-subtle/50 px-3.5 py-2.5 transition"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="grid h-6 w-6 place-items-center rounded-lg text-[10px] font-bold text-white shadow-xs"
                    style={{ backgroundColor: tool.color || '#ec4899' }}
                  >
                    {tool.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-ink">{tool.name}</span>
                    <span className="block text-[10px] text-muted">{tool.account_count || 0} accounts</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleVisibility(tool.id)}
                    className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface"
                    title={tool.visible ? 'Hide from sidebar' : 'Show in sidebar'}
                  >
                    {tool.visible ? (
                      <Eye className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-muted" />
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-line/60 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold text-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="clay-sakura rounded-xl px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 shadow-sm transition hover:scale-[1.02]"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}
