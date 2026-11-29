import {
  BarChart3, CalendarDays, CheckSquare, Gauge, Hourglass, LayoutDashboard, Map, Settings, StickyNote, Target,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/goals', label: 'My Goals', icon: Target },
  { to: '/tasks', label: 'Daily Tasks', icon: CheckSquare },
  { to: '/countdown-wall', label: 'Countdown Wall', icon: Gauge },
  { to: '/upcoming', label: 'Upcoming Deadlines', icon: Hourglass },
  { to: '/roadmap', label: 'Milestone Roadmap', icon: Map },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Shown in the phone bottom bar (the rest live in the hamburger drawer).
export const BOTTOM_ITEMS = ['/', '/calendar', '/tasks', '/countdown-wall'];
