import { useState, useEffect, useMemo } from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

/**
 * CUTE CHERRY BLOSSOM COUNTDOWN CLOCK
 * Combines Skeuomorphism (3D elevated tactile digit pods),
 * Claymorphism (soft curved pastel containers with inner specular highlights),
 * and Glassmorphism (subtle backdrop blur, delicate pastel borders).
 *
 * Supported props:
 * - targetDate / deadline: ISO date string or timestamp
 * - completed: boolean
 * - completedAt: ISO date string
 * - size: 'sm' | 'md' | 'lg' | 'hero' (default: 'md')
 * - variant: 'sakura' | 'lavender' | 'sky' | 'mint' | 'peach' (or auto computed from urgency)
 * - label: custom header label (default: 'TIME REMAINING')
 * - showDeadline: boolean (default: true)
 * - timeZone: string
 * - onExpire: callback function
 */
export default function DigitalCountdown({
  targetDate,
  deadline,
  completed = false,
  completedAt = null,
  size = 'md',
  variant,
  label = 'TIME REMAINING',
  showDeadline = true,
  timeZone,
  onExpire,
}) {
  const finalTarget = deadline || targetDate;

  // Calculate live diff
  const calculateTime = () => {
    if (!finalTarget) return null;
    const targetMs = new Date(finalTarget).getTime();
    const nowMs = Date.now();
    const diff = targetMs - nowMs;

    if (diff <= 0) {
      const overdueMs = Math.abs(diff);
      const overdueDays = Math.floor(overdueMs / (1000 * 60 * 60 * 24));
      const overdueHours = Math.floor((overdueMs / (1000 * 60 * 60)) % 24);
      const overdueMinutes = Math.floor((overdueMs / 1000 / 60) % 60);
      const overdueSeconds = Math.floor((overdueMs / 1000) % 60);
      return {
        days: overdueDays,
        hours: overdueHours,
        minutes: overdueMinutes,
        seconds: overdueSeconds,
        isOverdue: true,
        diff,
      };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / 1000 / 60) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return {
      days,
      hours,
      minutes,
      seconds,
      isOverdue: false,
      diff,
    };
  };

  const [time, setTime] = useState(calculateTime);

  useEffect(() => {
    if (completed) return;
    const timer = setInterval(() => {
      const next = calculateTime();
      setTime(next);
      if (next?.isOverdue && onExpire && Math.abs(next.diff) < 1500) {
        onExpire();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [finalTarget, completed]);

  // Determine status & auto theme color if not explicitly forced
  const statusInfo = useMemo(() => {
    if (completed) {
      return {
        status: 'completed',
        label: 'TARGET COMPLETED',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
        palette: 'mint',
      };
    }

    if (!time || !finalTarget) {
      return {
        status: 'none',
        label: 'NO DEADLINE SET',
        badgeColor: 'bg-subtle text-muted',
        palette: 'lavender',
      };
    }

    if (time.isOverdue) {
      return {
        status: 'overdue',
        label: 'OVERDUE',
        badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
        palette: 'overdue',
      };
    }

    // Urgent: < 24 hours
    if (time.diff < 1000 * 60 * 60 * 24) {
      return {
        status: 'urgent',
        label: 'URGENT — DUE TODAY',
        badgeColor: 'bg-red-100 text-red-800 animate-pulse dark:bg-red-950/70 dark:text-red-300',
        palette: 'urgent',
      };
    }

    // Approaching: < 3 days
    if (time.diff < 1000 * 60 * 60 * 24 * 3) {
      return {
        status: 'approaching',
        label: 'APPROACHING DEADLINE',
        badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
        palette: 'peach',
      };
    }

    // Normal: soft sakura or lavender
    return {
      status: 'normal',
      label: 'ON TRACK',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
      palette: 'sakura',
    };
  }, [completed, time, finalTarget]);

  const activePalette = variant || statusInfo.palette;

  // Visual Theme Configurations (Skeuomorphic + Claymorphic + Glassmorphic with Cherry Blossom)
  const themeStyles = {
    sakura: {
      cardBg: 'from-rose-50/70 via-pink-50/50 to-white/70 dark:from-rose-950/40 dark:via-pink-950/20 dark:to-neutral-900/60',
      border: 'border-rose-200/70 dark:border-rose-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(251,113,133,0.18)]',
      digitBox: 'bg-gradient-to-b from-white via-rose-50/80 to-pink-100/70 dark:from-neutral-800 dark:via-rose-950/40 dark:to-neutral-900',
      digitBorder: 'border-rose-200/80 dark:border-rose-800/40',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(244,63,94,0.18),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(251,113,133,0.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-rose-600 dark:text-rose-300',
      digitGlow: 'drop-shadow-[0_0_8px_rgba(251,113,133,0.4)]',
      subText: 'text-rose-500/80 dark:text-rose-400',
      dotText: 'text-rose-400',
      flowerColor: '🌸',
    },
    lavender: {
      cardBg: 'from-purple-50/70 via-indigo-50/50 to-white/70 dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-neutral-900/60',
      border: 'border-purple-200/70 dark:border-purple-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(168,85,247,0.18)]',
      digitBox: 'bg-gradient-to-b from-white via-purple-50/80 to-indigo-100/70 dark:from-neutral-800 dark:via-purple-950/40 dark:to-neutral-900',
      digitBorder: 'border-purple-200/80 dark:border-purple-800/40',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(168,85,247,0.18),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(168,85,247,0.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-purple-600 dark:text-purple-300',
      digitGlow: 'drop-shadow-[0_0_8px_rgba(168,85,247,0.4)]',
      subText: 'text-purple-500/80 dark:text-purple-400',
      dotText: 'text-purple-400',
      flowerColor: '🪻',
    },
    sky: {
      cardBg: 'from-sky-50/70 via-blue-50/50 to-white/70 dark:from-sky-950/40 dark:via-blue-950/20 dark:to-neutral-900/60',
      border: 'border-sky-200/70 dark:border-sky-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(56,189,248,0.18)]',
      digitBox: 'bg-gradient-to-b from-white via-sky-50/80 to-blue-100/70 dark:from-neutral-800 dark:via-sky-950/40 dark:to-neutral-900',
      digitBorder: 'border-sky-200/80 dark:border-sky-800/40',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(56,189,248,0.18),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(56,189,248,0.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-sky-600 dark:text-sky-300',
      digitGlow: 'drop-shadow-[0_0_8px_rgba(56,189,248,0.4)]',
      subText: 'text-sky-500/80 dark:text-sky-400',
      dotText: 'text-sky-400',
      flowerColor: '💠',
    },
    mint: {
      cardBg: 'from-emerald-50/70 via-teal-50/50 to-white/70 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-neutral-900/60',
      border: 'border-emerald-200/70 dark:border-emerald-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(16,185,129,0.18)]',
      digitBox: 'bg-gradient-to-b from-white via-emerald-50/80 to-teal-100/70 dark:from-neutral-800 dark:via-emerald-950/40 dark:to-neutral-900',
      digitBorder: 'border-emerald-200/80 dark:border-emerald-800/40',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(16,185,129,0.18),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(16,185,129,0.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-emerald-600 dark:text-emerald-300',
      digitGlow: 'drop-shadow-[0_0_8px_rgba(16,185,129,0.4)]',
      subText: 'text-emerald-500/80 dark:text-emerald-400',
      dotText: 'text-emerald-400',
      flowerColor: '🌿',
    },
    peach: {
      cardBg: 'from-orange-50/70 via-rose-50/50 to-white/70 dark:from-orange-950/40 dark:via-rose-950/20 dark:to-neutral-900/60',
      border: 'border-orange-200/70 dark:border-orange-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(249,115,22,0.18)]',
      digitBox: 'bg-gradient-to-b from-white via-orange-50/80 to-rose-100/70 dark:from-neutral-800 dark:via-orange-950/40 dark:to-neutral-900',
      digitBorder: 'border-orange-200/80 dark:border-orange-800/40',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(249,115,22,0.18),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(249,115,22,0.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-orange-600 dark:text-orange-300',
      digitGlow: 'drop-shadow-[0_0_8px_rgba(249,115,22,0.4)]',
      subText: 'text-orange-500/80 dark:text-orange-400',
      dotText: 'text-orange-400',
      flowerColor: '🍑',
    },
    urgent: {
      cardBg: 'from-red-50/80 via-rose-50/60 to-white/70 dark:from-red-950/50 dark:via-rose-950/30 dark:to-neutral-900/60',
      border: 'border-red-300/80 dark:border-red-800/50',
      glow: 'shadow-[0_8px_24px_-4px_rgba(239,68,68,0.25)]',
      digitBox: 'bg-gradient-to-b from-white via-red-50/90 to-rose-100/80 dark:from-neutral-800 dark:via-red-950/50 dark:to-neutral-900',
      digitBorder: 'border-red-300/90 dark:border-red-700/50',
      digitShadow: 'shadow-[0_4px_12px_-2px_rgba(239,68,68,0.22),inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(239,68,68,0.2)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.4)]',
      digitText: 'text-red-600 dark:text-red-300',
      digitGlow: 'drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]',
      subText: 'text-red-500 font-bold',
      dotText: 'text-red-500',
      flowerColor: '🌺',
    },
    overdue: {
      cardBg: 'from-rose-100/60 via-neutral-100/40 to-white dark:from-rose-950/30 dark:via-neutral-900 dark:to-neutral-900',
      border: 'border-rose-300/70 dark:border-rose-900/40',
      glow: 'shadow-[0_8px_24px_-4px_rgba(244,63,94,0.15)]',
      digitBox: 'bg-gradient-to-b from-white via-rose-50/50 to-neutral-100 dark:from-neutral-800 dark:via-neutral-850 dark:to-neutral-900',
      digitBorder: 'border-rose-200 dark:border-neutral-700',
      digitShadow: 'shadow-neu-inset',
      digitText: 'text-rose-700 dark:text-rose-400',
      digitGlow: '',
      subText: 'text-rose-500',
      dotText: 'text-rose-400',
      flowerColor: '🥀',
    },
  };

  const currentTheme = themeStyles[activePalette] || themeStyles.sakura;

  // Format Deadline footer string: "DEADLINE: 12 DEC 2026, 09:15"
  const formattedDeadline = useMemo(() => {
    if (!finalTarget) return null;
    try {
      const d = new Date(finalTarget);
      const datePart = d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone,
      }).toUpperCase();
      const timePart = d.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone,
      });
      return `${datePart}, ${timePart}`;
    } catch {
      return null;
    }
  }, [finalTarget, timeZone]);

  const pad = (n) => String(n).padStart(2, '0');

  // Size scalers
  const isSm = size === 'sm';
  const isLg = size === 'lg' || size === 'hero';

  // Compact inline watch for small spaces
  if (isSm) {
    if (completed) {
      return (
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-xs dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          <span>Completed</span>
        </div>
      );
    }

    if (!time) {
      return <span className="text-xs text-muted">No deadline</span>;
    }

    return (
      <div className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border ${currentTheme.border} bg-gradient-to-r ${currentTheme.cardBg} px-2.5 py-1.5 backdrop-blur-md ${currentTheme.glow}`}>
        <span className="text-xs">{currentTheme.flowerColor}</span>
        <div className="flex items-center gap-1 font-digital text-xs font-black tracking-wide">
          <span className={`tabular-nums ${currentTheme.digitText} ${currentTheme.digitGlow}`}>
            {time.days > 0 ? `${time.days}d ` : ''}
            {pad(time.hours)}:{pad(time.minutes)}:{pad(time.seconds)}
          </span>
        </div>
        <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${statusInfo.badgeColor}`}>
          {time.isOverdue ? 'Overdue' : statusInfo.label}
        </span>
      </div>
    );
  }

  // Completed State for Full Clock
  if (completed) {
    return (
      <div className={`relative overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-white/80 p-4.5 sm:p-5 shadow-clay dark:border-emerald-900/40 dark:from-emerald-950/30 dark:to-neutral-900`}>
        <div className="flex items-center justify-between pb-3 border-b border-emerald-200/50 dark:border-emerald-900/40">
          <div className="flex items-center gap-2">
            <span className="text-sm">🌸</span>
            <span className="text-[11px] font-black tracking-widest text-emerald-700 dark:text-emerald-300 uppercase">
              STATUS
            </span>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
            TARGET COMPLETED
          </span>
        </div>

        <div className="my-4 flex items-center justify-center gap-3 py-2">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 animate-bounce" />
          <div className="text-center">
            <h3 className="font-digital text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-200">
              GOAL MASTERED
            </h3>
            <p className="text-xs text-emerald-600/80 font-medium">All milestones and deadlines achieved</p>
          </div>
        </div>

        {formattedDeadline && showDeadline && (
          <div className="pt-2.5 border-t border-emerald-200/50 flex items-center justify-between text-[11px] font-semibold text-emerald-700/80">
            <span>DEADLINE</span>
            <span className="font-digital tracking-wide">{formattedDeadline}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full max-w-full overflow-hidden rounded-2xl sm:rounded-3xl border ${currentTheme.border} bg-gradient-to-br ${currentTheme.cardBg} p-3 sm:p-5 backdrop-blur-md ${currentTheme.glow} transition-all duration-300`}
    >
      {/* Decorative Floral Background Watermark */}
      <span className="pointer-events-none absolute -right-3 -top-3 text-4xl opacity-15 select-none">
        🌸
      </span>

      {/* Header: Label & Status Badge */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 mb-2.5 border-b border-rose-200/40 dark:border-white/5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs animate-pulse shrink-0">🌸</span>
          <span className="truncate text-[10px] sm:text-[11px] font-black tracking-wider text-ink/75 dark:text-ink uppercase">
            {time?.isOverdue ? 'TIME OVERDUE' : label}
          </span>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wider uppercase shadow-xs ${statusInfo.badgeColor}`}>
          {time?.isOverdue ? 'OVERDUE' : statusInfo.label}
        </span>
      </div>

      {/* Main Digital Pods: [ DAYS ] [ HOURS ] [ MINS ] [ SECS ] */}
      <div className="my-1.5 grid grid-cols-4 gap-1.5 sm:gap-3">
        {/* DAYS POD */}
        <div className="flex min-w-0 flex-col items-center">
          <div
            className={`relative flex w-full flex-col items-center justify-center rounded-xl sm:rounded-2xl border ${currentTheme.digitBorder} ${currentTheme.digitBox} ${currentTheme.digitShadow} px-1 py-1.5 sm:py-3 transition-transform duration-150`}
          >
            {/* Top Gloss Highlight */}
            <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 top-1 h-[2px] rounded-full bg-white/80 dark:bg-white/20" />
            <span
              className={`font-digital ${isLg ? 'text-xl min-[360px]:text-2xl sm:text-4xl' : 'text-lg min-[360px]:text-xl sm:text-3xl'} font-black tabular-nums tracking-normal sm:tracking-wider ${currentTheme.digitText} ${currentTheme.digitGlow}`}
            >
              {time ? pad(time.days) : '00'}
            </span>
          </div>
          <span className={`mt-1 text-[8px] min-[360px]:text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${currentTheme.subText}`}>
            DAYS
          </span>
        </div>

        {/* HOURS POD */}
        <div className="flex min-w-0 flex-col items-center">
          <div
            className={`relative flex w-full flex-col items-center justify-center rounded-xl sm:rounded-2xl border ${currentTheme.digitBorder} ${currentTheme.digitBox} ${currentTheme.digitShadow} px-1 py-1.5 sm:py-3 transition-transform duration-150`}
          >
            <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 top-1 h-[2px] rounded-full bg-white/80 dark:bg-white/20" />
            <span
              className={`font-digital ${isLg ? 'text-xl min-[360px]:text-2xl sm:text-4xl' : 'text-lg min-[360px]:text-xl sm:text-3xl'} font-black tabular-nums tracking-normal sm:tracking-wider ${currentTheme.digitText} ${currentTheme.digitGlow}`}
            >
              {time ? pad(time.hours) : '00'}
            </span>
          </div>
          <span className={`mt-1 text-[8px] min-[360px]:text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${currentTheme.subText}`}>
            HOURS
          </span>
        </div>

        {/* MINS POD */}
        <div className="flex min-w-0 flex-col items-center">
          <div
            className={`relative flex w-full flex-col items-center justify-center rounded-xl sm:rounded-2xl border ${currentTheme.digitBorder} ${currentTheme.digitBox} ${currentTheme.digitShadow} px-1 py-1.5 sm:py-3 transition-transform duration-150`}
          >
            <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 top-1 h-[2px] rounded-full bg-white/80 dark:bg-white/20" />
            <span
              className={`font-digital ${isLg ? 'text-xl min-[360px]:text-2xl sm:text-4xl' : 'text-lg min-[360px]:text-xl sm:text-3xl'} font-black tabular-nums tracking-normal sm:tracking-wider ${currentTheme.digitText} ${currentTheme.digitGlow}`}
            >
              {time ? pad(time.minutes) : '00'}
            </span>
          </div>
          <span className={`mt-1 text-[8px] min-[360px]:text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${currentTheme.subText}`}>
            MINS
          </span>
        </div>

        {/* SECS POD */}
        <div className="flex min-w-0 flex-col items-center">
          <div
            className={`relative flex w-full flex-col items-center justify-center rounded-xl sm:rounded-2xl border ${currentTheme.digitBorder} ${currentTheme.digitBox} ${currentTheme.digitShadow} px-1 py-1.5 sm:py-3 transition-transform duration-150`}
          >
            <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 top-1 h-[2px] rounded-full bg-white/80 dark:bg-white/20" />
            <span
              className={`font-digital ${isLg ? 'text-xl min-[360px]:text-2xl sm:text-4xl' : 'text-lg min-[360px]:text-xl sm:text-3xl'} font-black tabular-nums tracking-normal sm:tracking-wider ${currentTheme.digitText} ${currentTheme.digitGlow}`}
            >
              {time ? pad(time.seconds) : '00'}
            </span>
          </div>
          <span className={`mt-1 text-[8px] min-[360px]:text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${currentTheme.subText}`}>
            SECS
          </span>
        </div>
      </div>

      {/* Footer: DEADLINE: 12 DEC 2026, 09:15 */}
      {formattedDeadline && showDeadline && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-rose-200/50 pt-2 text-[10px] sm:text-[11px] font-bold text-muted dark:border-white/5">
          <span className="flex items-center gap-1 uppercase tracking-wider">
            <Clock className="h-3 w-3 text-rose-500 shrink-0" />
            DEADLINE
          </span>
          <span className="font-digital tracking-wide text-ink dark:text-rose-200">
            {formattedDeadline}
          </span>
        </div>
      )}
    </div>
  );
}
