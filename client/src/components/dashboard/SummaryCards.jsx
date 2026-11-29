import { AlertCircle, CheckCircle2, Clock3, Target } from 'lucide-react';

const ITEMS = [
  { key: 'total', label: 'Total Goals', icon: Target, tone: 'text-brand bg-brand-soft' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-300' },
  { key: 'pending', label: 'Pending', icon: Clock3, tone: 'text-sky-600 bg-sky-500/10 dark:text-sky-300' },
  { key: 'overdue', label: 'Overdue', icon: AlertCircle, tone: 'text-red-600 bg-red-500/10 dark:text-red-300' },
];

export default function SummaryCards({ goals }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {ITEMS.map(({ key, label, icon: Icon, tone }) => (
        <div key={key} className="card animate-rise p-3.5 sm:p-4">
          <div className={`mb-2 grid h-8 w-8 place-items-center rounded-lg ${tone}`}><Icon className="h-4 w-4" /></div>
          <p className="text-2xl font-semibold tabular-nums leading-none">{goals[key]}</p>
          <p className="mt-1 text-xs text-muted">{label}</p>
        </div>
      ))}
    </div>
  );
}
