import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LogOut, Moon, Sun, Bell, PanelLeftClose, PanelLeftOpen,
  Bot, SlidersHorizontal, Sparkles, ChevronRight, Plus
} from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { aiToolsApi } from '../../services/api.js';
import SidebarCustomizerModal from './SidebarCustomizerModal.jsx';

export function Logo({ collapsed = false }) {
  return (
    <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
      <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-400 via-pink-400 to-indigo-500 text-white shadow-[0_6px_16px_-4px_rgba(244,63,94,0.4),inset_0_1px_1px_rgba(255,255,255,0.7)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
        <span className="absolute -top-1 -right-1 text-[11px] animate-pulse">🌸</span>
      </div>
      {!collapsed && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-[17px] font-extrabold tracking-tight text-ink">TimeWise</span>
            <span className="rounded-full bg-rose-100 px-1.5 py-0.2 text-[9px] font-bold text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              Sakura
            </span>
          </div>
          <span className="block text-[10px] font-semibold tracking-wider text-muted uppercase">Smart Planner & Goals</span>
        </div>
      )}
    </div>
  );
}

export function NavList({ onNavigate, collapsed = false, aiTools = [], onOpenCustomizer }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex min-h-[42px] items-center rounded-2xl text-sm font-semibold transition-all duration-150 ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3.5'
            } ${
              isActive
                ? 'clay-sakura text-rose-600 dark:text-rose-300 font-bold border-rose-300/40 shadow-sm'
                : 'text-muted hover:bg-rose-50/60 hover:text-ink hover:shadow-sm dark:hover:bg-white/5'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    isActive ? 'text-rose-500' : ''
                  }`}
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </div>
              {!collapsed && badge && (
                <span className="text-xs">{badge}</span>
              )}
            </>
          )}
        </NavLink>
      ))}

      {/* Dynamic AI Tools Section */}
      <div className="my-2 border-t border-line/60 pt-2">
        {!collapsed && (
          <div className="mb-1.5 flex items-center justify-between px-3 text-[11px] font-bold uppercase tracking-wider text-muted">
            <span className="flex items-center gap-1.5 text-rose-500">
              <Sparkles className="h-3 w-3" />
              AI Tools
            </span>
            <button
              type="button"
              onClick={onOpenCustomizer}
              title="Customize sidebar"
              className="text-muted hover:text-ink rounded p-0.5"
            >
              <SlidersHorizontal className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="space-y-0.5">
          {aiTools.length === 0 ? (
            !collapsed && (
              <NavLink
                to="/ai-tools"
                onClick={onNavigate}
                className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-muted hover:bg-surface/80 hover:text-ink"
              >
                <Plus className="h-3.5 w-3.5 text-rose-400" />
                <span>Add AI Tool</span>
              </NavLink>
            )
          ) : (
            aiTools.map((tool) => (
              <NavLink
                key={tool.id}
                to={`/ai-tools?tool=${tool.id}`}
                onClick={onNavigate}
                title={collapsed ? tool.name : undefined}
                className={({ isActive }) =>
                  `flex min-h-[36px] items-center rounded-xl text-xs font-medium transition ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } ${
                    isActive
                      ? 'bg-rose-100/70 text-rose-700 font-semibold dark:bg-rose-950/40 dark:text-rose-300'
                      : 'text-muted hover:bg-surface/80 hover:text-ink'
                  }`
                }
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-lg text-white text-[10px] font-bold shadow-xs"
                    style={{ backgroundColor: tool.color || '#ec4899' }}
                  >
                    {tool.name.slice(0, 1).toUpperCase()}
                  </div>
                  {!collapsed && <span className="truncate">{tool.name}</span>}
                </div>
                {!collapsed && tool.account_count > 0 && (
                  <span className="rounded-full bg-surface px-1.5 py-0.2 text-[10px] font-semibold text-muted shadow-xs">
                    {tool.account_count}
                  </span>
                )}
              </NavLink>
            ))
          )}
        </div>
      </div>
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
          <Bell className="h-4 w-4 text-rose-500" />
          {!collapsed && <span>Notifications</span>}
        </span>
        {unreadCount > 0 && (
          <span className="rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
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
            {resolved === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-rose-500" />}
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
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-400 to-pink-400 text-sm font-bold text-white shadow-xs">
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
            {resolved === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-rose-500" />}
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

  const [aiTools, setAiTools] = useState([]);
  const [customizerOpen, setCustomizerOpen] = useState(false);

  const fetchAiTools = async () => {
    try {
      const res = await aiToolsApi.listTools();
      setAiTools(res.tools || []);
    } catch (err) {
      // fallback silent
    }
  };

  useEffect(() => {
    fetchAiTools();
    const interval = setInterval(fetchAiTools, 30000);
    return () => clearInterval(interval);
  }, []);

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
    <>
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
          <NavList
            collapsed={collapsed}
            aiTools={aiTools}
            onOpenCustomizer={() => setCustomizerOpen(true)}
          />
        </div>
        <UserFooter collapsed={collapsed} />
      </aside>

      {customizerOpen && (
        <SidebarCustomizerModal
          aiTools={aiTools}
          onClose={() => setCustomizerOpen(false)}
          onSaved={fetchAiTools}
        />
      )}
    </>
  );
}
