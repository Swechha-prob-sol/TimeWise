import { memo } from 'react';
import { useNow } from '../hooks/useNow.js';
import { formatDeadline, getCountdownState, getRemaining, two } from '../utils/time.js';

// Visual themes per state. Cyan = normal, amber = approaching/urgent, red = overdue, green = completed.
const THEMES = {
  normal: { digit: 'text-cyan-300', glow: '0 0 10px rgb(34 211 238 / .55), 0 0 22px rgb(34 211 238 / .25)', ring: 'ring-cyan-400/20', label: 'TIME REMAINING', labelColor: 'text-cyan-200/60' },
  approaching: { digit: 'text-amber-300', glow: '0 0 10px rgb(251 191 36 / .6), 0 0 22px rgb(251 191 36 / .3)', ring: 'ring-amber-400/40', label: 'DEADLINE APPROACHING', labelColor: 'text-amber-200/70' },
  urgent: { digit: 'text-orange-400', glow: '0 0 12px rgb(251 146 60 / .75), 0 0 28px rgb(249 115 22 / .45)', ring: 'ring-orange-500/60', label: 'URGENT', labelColor: 'text-orange-300/80', pulse: true },
  overdue: { digit: 'text-red-400', glow: '0 0 12px rgb(248 113 113 / .75), 0 0 26px rgb(239 68 68 / .4)', ring: 'ring-red-500/60', label: 'OVERDUE · TIME ELAPSED', labelColor: 'text-red-300/80' },
  completed: { digit: 'text-emerald-300', glow: '0 0 10px rgb(52 211 153 / .5)', ring: 'ring-emerald-400/30', label: 'COMPLETED', labelColor: 'text-emerald-200/70' },
};

const SIZES = {
  sm: { box: 'px-1.5 py-1.5 sm:px-2', digit: 'text-xl sm:text-2xl', unit: 'text-[8px] sm:text-[9px]', gap: 'gap-1.5', head: 'text-[9px]' },
  md: { box: 'px-2 py-2 sm:px-3 sm:py-2.5', digit: 'text-3xl sm:text-4xl', unit: 'text-[9px] sm:text-[10px]', gap: 'gap-2', head: 'text-[10px]' },
  lg: { box: 'px-2 py-3 sm:px-4 sm:py-4', digit: 'text-4xl sm:text-6xl', unit: 'text-[10px] sm:text-xs', gap: 'gap-2 sm:gap-3', head: 'text-xs' },
};

function Unit({ value, unit, theme, size }) {
  const s = SIZES[size];
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div
        className={`flex w-full items-center justify-center overflow-hidden rounded-lg bg-slate-950 ring-1 ring-inset ${theme.ring} ${s.box}
          shadow-[inset_0_2px_6px_rgb(0_0_0/.7),inset_0_-1px_0_rgb(255_255_255/.04)]`}
        style={{ backgroundImage: 'linear-gradient(180deg, rgb(255 255 255 / .05), transparent 45%)' }}
      >
        <span
          key={value}
          className={`font-digital tabular-nums leading-none tracking-wider animate-tick ${theme.digit} ${s.digit}`}
          style={{ textShadow: theme.glow }}
        >
          {value}
        </span>
      </div>
      <span className={`mt-1 font-semibold tracking-[0.18em] text-slate-400 ${s.unit}`}>{unit}</span>
    </div>
  );
}

/**
 * Reusable digital-watch countdown. Remaining time is always computed from the deadline timestamp
 * and the shared clock (useNow) — nothing is decremented locally, so it survives refreshes and
 * updates instantly when `deadline` changes.
 */
function DigitalCountdown({ deadline, completed = false, completedAt, size = 'md', showDeadline = true, timeZone, className = '' }) {
  const now = useNow();
  const state = getCountdownState(deadline, now, completed);
  const theme = THEMES[state];
  const s = SIZES[size];

  // Completed targets freeze at the moment they were completed (or show zeros if unknown).
  const r = getRemaining(deadline, state === 'completed' && completedAt ? new Date(completedAt).getTime() : now);
  const frozen = state === 'completed';
  const days = frozen ? (r.overdue ? 0 : r.days) : r.days;
  const values = frozen && !completedAt ? [0, 0, 0, 0] : [days, r.hours, r.minutes, r.seconds];

  return (
    <div
      role="timer"
      aria-label={`${theme.label}: ${values[0]} days ${values[1]} hours ${values[2]} minutes ${values[3]} seconds`}
      className={`w-full rounded-2xl bg-slate-900 p-2.5 ring-1 ring-inset ring-white/5 sm:p-3 ${theme.pulse ? 'animate-pulseGlow' : ''} ${className}`}
    >
      <div className={`mb-2 text-center font-semibold tracking-[0.22em] ${s.head} ${theme.labelColor}`}>
        {state === 'completed' ? '✓ COMPLETED' : theme.label}
      </div>
      <div className={`flex ${s.gap}`}>
        <Unit value={values[0] > 99 ? String(values[0]) : two(values[0])} unit="DAYS" theme={theme} size={size} />
        <Unit value={two(values[1])} unit="HOURS" theme={theme} size={size} />
        <Unit value={two(values[2])} unit="MINS" theme={theme} size={size} />
        <Unit value={two(values[3])} unit="SECS" theme={theme} size={size} />
      </div>
      {showDeadline && (
        <div className={`mt-2 text-center font-digital tracking-widest text-slate-400 ${s.head}`}>
          DEADLINE: {formatDeadline(deadline, timeZone)}
        </div>
      )}
    </div>
  );
}

export default memo(DigitalCountdown);
