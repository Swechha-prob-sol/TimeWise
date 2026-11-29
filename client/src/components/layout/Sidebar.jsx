import { NavLink } from 'react-router-dom';
import { LogOut, Moon, Sun, Bell } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white dark:text-bg">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 1.5" />
        </svg>
      </div>
      <span className="text-[17px] font-semibold tracking-tight">TimeWise</span>
    </div>
  );
}

export function NavList({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
              isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-subtle hover:text-ink'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function UserFooter() {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const { unreadCount, openNotifications } = useNotifications();

  return (
    <div className="space-y-3 border-t border-line pt-3">
      {/* Quick Action: Notification Bell */}
      <button
        onClick={openNotifications}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-muted hover:bg-subtle hover:text-ink transition"
      >
        <span className="flex items-center gap-2">
          <Bell className="h-4 w-4" />
          <span>Notifications</span>
        </span>
        {unreadCount > 0 && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      <div className="flex items-center gap-2">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <button className="btn-ghost h-9 w-9 !min-h-0 !px-0" onClick={toggle} aria-label="Toggle dark mode">
          {resolved === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button className="btn-ghost h-9 w-9 !min-h-0 !px-0" onClick={logout} aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-line bg-surface px-3 py-5 lg:flex">
      <div className="px-2"><Logo /></div>
      <div className="flex-1 overflow-y-auto"><NavList /></div>
      <UserFooter />
    </aside>
  );
}
