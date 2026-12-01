import { AlertCircle, CheckCircle2, Clock3, Target } from 'lucide-react';

const ITEMS = [
  { key: 'total', label: 'Total Goals', icon: Target, variant: 'clay-lavender', iconCls: 'bg-gradient-to-br from-rose-100 to-pink-100 text-rose-600 dark:from-rose-900/40 dark:to-pink-900/40 dark:text-rose-400' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, variant: 'clay-mint', iconCls: 'bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-600 dark:from-emerald-900/40 dark:to-teal-900/40 dark:text-emerald-400' },
  { key: 'pending', label: 'Pending', icon: Clock3, variant: 'clay-blue', iconCls: 'bg-gradient-to-br from-sky-100 to-blue-100 text-sky-600 dark:from-sky-900/40 dark:to-blue-900/40 dark:text-sky-400' },
  { key: 'overdue', label: 'Overdue', icon: AlertCircle, variant: 'clay-peach', iconCls: 'bg-gradient-to-br from-orange-100 to-red-100 text-red-600 dark:from-orange-900/40 dark:to-red-900/40 dark:text-red-400' },
];

export default function SummaryCards({ goals }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      {ITEMS.map(({ key, label, icon: Icon, variant, iconCls }) => (
        <div key={key} className={`clay-card-interactive ${variant} p-3.5 sm:p-5`}>
          <div className={`mb-2 grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl ${iconCls}`}><Icon className="h-4 w-4" /></div>
          <p className="text-2xl sm:text-3xl font-bold tabular-nums leading-none">{goals[key]}</p>
          <p className="mt-1 text-xs font-medium text-muted">{label}</p>
        </div>
      ))}
    </div>
  );
}
