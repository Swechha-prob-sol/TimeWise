import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Moon, Sun, Bell, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

export function Logo({ collapsed = false }) {
  return (
    <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-white shadow-[0_6px_14px_-4px_rgb(99_102_241_/_0.5),inset_0_1px_1px_rgb(255_255_255_/_0.45)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
      </div>
      {!collapsed && (
        <div className="leading-tight">
          <span className="block text-[17px] font-extrabold tracking-tight text-ink">TimeWise</span>
          <span className="block text-[10px] font-semibold tracking-wider text-muted uppercase">Smart Planner</span>
        </div>
      )}
    </div>
  );
}

export function NavList({ onNavigate, collapsed = false }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex min-h-[42px] items-center rounded-2xl text-sm font-semibold transition-all duration-150 ${
              collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
            } ${
              isActive
                ? 'bg-gradient-to-r from-indigo-500/15 via-violet-500/10 to-sky-400/10 text-brand shadow-neu-inset border border-brand/15'
                : 'text-muted hover:bg-white/60 hover:text-ink hover:shadow-sm dark:hover:bg-white/5'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                  isActive ? 'text-brand' : ''
                }`}
              />
              {!collapsed && <span className="truncate">{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function UserFooter({ collapsed = false }) {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const { unreadCount, openNotifications } = useNotifications();

  return (
    <div className="space-y-3 border-t border-line/70 pt-3">
      {/* Quick Action: Notification Bell */}
      <button
        type="button"
        onClick={openNotifications}
        title="Notifications"
        className={`flex w-full items-center rounded-2xl border border-white/70 bg-surface/80 py-2 text-xs font-semibold text-muted shadow-neu transition hover:text-ink active:shadow-neu-inset dark:border-white/10 ${
          collapsed ? 'justify-center px-0' : 'justify-between px-3'
        }`}
      >
        <span className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand" />
          {!collapsed && <span>Notifications</span>}
        </span>
        {unreadCount > 0 && (
          <span className="rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
            {unreadCount}
          </span>
        )}
      </button>

      {collapsed ? (
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            className="btn-outline h-9 w-9 !min-h-0 !px-0 rounded-xl"
            onClick={toggle}
            aria-label="Toggle dark mode"
            title="Toggle theme"
          >
            {resolved === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>
          <button
            type="button"
            className="btn-outline h-9 w-9 !min-h-0 !px-0 rounded-xl"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-white/70 bg-surface/60 p-2 dark:border-white/10">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-sm font-bold text-brand">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-ink">{user.name}</p>
            <p className="truncate text-[11px] text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            className="btn-ghost h-8 w-8 !min-h-0 !px-0 rounded-xl"
            onClick={toggle}
            aria-label="Toggle dark mode"
            title="Toggle theme"
          >
            {resolved === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>
          <button
            type="button"
            className="btn-ghost h-8 w-8 !min-h-0 !px-0 rounded-xl"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('tw_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tw_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <aside
      className={`glass-nav sticky top-0 hidden h-dvh shrink-0 flex-col gap-5 border-r px-3 py-5 transition-[width] duration-200 lg:flex ${
        collapsed ? 'w-[78px]' : 'w-64'
      }`}
    >
      <div className={`flex items-center ${collapsed ? 'flex-col gap-3' : 'justify-between px-1.5'}`}>
        <Logo collapsed={collapsed} />
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="btn-ghost h-8 w-8 !min-h-0 !px-0 rounded-xl text-muted hover:text-ink"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto pr-0.5">
        <NavList collapsed={collapsed} />
      </div>
      <UserFooter collapsed={collapsed} />
    </aside>
  );
}
