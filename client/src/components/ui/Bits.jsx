export function ProgressBar({ value = 0, color, className = '' }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-subtle ${className}`}
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${v}%`,
          background: color || 'linear-gradient(90deg, rgb(var(--brand)), rgb(var(--lavender)))',
        }}
      />
    </div>
  );
}

const PRIORITY = {
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 before:bg-slate-400',
  medium: 'bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 before:bg-sky-500',
  high: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 before:bg-amber-500',
  critical: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300 before:bg-red-500',
};

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide shadow-neu before:inline-block before:h-1.5 before:w-1.5 before:rounded-full ${PRIORITY[priority] || PRIORITY.medium}`}
    >
      {priority}
    </span>
  );
}

export function CategoryDot({ color, name }) {
  if (!name) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-offset-1"
        style={{ background: color, ringColor: color ? `${color}40` : undefined }}
      />
      <span className="truncate">{name}</span>
    </span>
  );
}
