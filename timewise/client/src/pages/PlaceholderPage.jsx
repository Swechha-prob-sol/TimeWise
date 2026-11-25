import { Sparkles } from 'lucide-react';
import { NAV_ITEMS } from '../components/layout/navItems.js';

// Phase-1 stand-in for sections whose features arrive in later development phases.
export default function PlaceholderPage({ path, description, planned = [] }) {
  const item = NAV_ITEMS.find((n) => n.to === path);
  const Icon = item?.icon || Sparkles;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{item?.label}</h1>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <div className="card animate-rise p-6 sm:p-10">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon className="h-7 w-7" /></div>
          <p className="font-medium">Coming in the next development phase</p>
          <p className="text-sm text-muted">The navigation, layout and database for this section are ready.</p>
          {planned.length > 0 && (
            <ul className="mt-2 w-full space-y-1.5 text-left text-sm text-muted">
              {planned.map((p) => <li key={p} className="flex gap-2"><span className="text-brand">•</span>{p}</li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
