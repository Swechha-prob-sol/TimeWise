import { AlertTriangle, Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-muted" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-indigo-500" /> {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-line/50 bg-subtle/40 px-6 py-10 text-center">
      {Icon && (
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 dark:from-indigo-900/30 dark:to-violet-900/30 dark:text-indigo-400">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-muted">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-orange-200/60 bg-gradient-to-br from-orange-50/80 to-red-50/60 px-6 py-10 text-center dark:border-orange-500/20 dark:from-orange-900/20 dark:to-red-900/20" role="alert">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-orange-100 to-red-100 text-red-500 dark:from-orange-900/40 dark:to-red-900/40">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-ink">Something went wrong</p>
      <p className="max-w-xs text-xs leading-relaxed text-muted">{error?.message || 'Please try again.'}</p>
      {onRetry && <button className="btn-outline mt-1" onClick={onRetry}>Try again</button>}
    </div>
  );
}
