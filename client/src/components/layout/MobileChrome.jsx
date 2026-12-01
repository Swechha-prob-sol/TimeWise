import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Bell, MoreHorizontal, Plus, X } from 'lucide-react';
import { BOTTOM_ITEMS, NAV_ITEMS } from './navItems.js';
import { Logo, UserFooter } from './Sidebar.jsx';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

const SHORT_LABELS = {
  '/': 'Home',
  '/goals': 'Goals',
  '/calendar': 'Calendar',
  '/ai-tools': 'AI Tools',
};

export function MobileTopBar() {
  const { unreadCount, openNotifications } = useNotifications();

  return (
    <header className="glass-nav sticky top-0 z-30 flex min-h-[3.5rem] items-center justify-between border-b border-rose-200/60 px-3 pt-[env(safe-area-inset-top)] dark:border-rose-900/30 lg:hidden">
      <Logo />
      <button
        type="button"
        onClick={openNotifications}
        className="btn-outline relative h-11 w-11 !min-h-0 !px-0 rounded-2xl"
        aria-label="Notifications"
      >
        <Bell className="h-4.5 w-4.5 text-rose-500" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-1 text-[9px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </header>
  );
}

export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const { openQuickAdd } = useQuickAdd();
  const { unreadCount, openNotifications } = useNotifications();
  const location = useLocation();

  const primaryItems = BOTTOM_ITEMS.map((to) => NAV_ITEMS.find((n) => n.to === to)).filter(Boolean);
  const secondaryItems = NAV_ITEMS.filter((n) => !BOTTOM_ITEMS.includes(n.to));
  const isSecondaryActive = secondaryItems.some((n) => location.pathname.startsWith(n.to));

  return (
    <>
      {/* Floating Quick Add Button above Bottom Nav */}
      <button
        type="button"
        onClick={() => openQuickAdd('smart')}
        aria-label="Quick Add"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-rose-400 text-white shadow-[0_10px_26px_-4px_rgba(244,63,94,0.55),inset_0_1px_1px_rgba(255,255,255,0.45)] transition active:scale-95 lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Fixed Bottom Navigation Bar: Home, Goals, Calendar, AI Tools, More */}
      <nav
        className="glass-nav fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-rose-200/60 pb-[env(safe-area-inset-bottom)] dark:border-rose-900/30 lg:hidden"
        aria-label="Mobile navigation"
      >
        {primaryItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              `flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold transition ${
                isActive ? 'text-rose-600 dark:text-rose-300' : 'text-muted hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-xl transition ${
                    isActive ? 'bg-rose-100/90 dark:bg-rose-950/60' : ''
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate max-w-full">{SHORT_LABELS[to] || label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold transition ${
            moreOpen || isSecondaryActive ? 'text-rose-600 dark:text-rose-300' : 'text-muted hover:text-ink'
          }`}
          aria-label="More sections"
        >
          <span
            className={`relative flex h-7 w-11 items-center justify-center rounded-xl transition ${
              moreOpen || isSecondaryActive ? 'bg-rose-100/90 dark:bg-rose-950/60' : ''
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-rose-500" />
            )}
          </span>
          <span>More</span>
        </button>
      </nav>

      {/* "More" Bottom Sheet Drawer */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <button
            type="button"
            aria-label="Close more menu"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMoreOpen(false)}
          />
          <div className="glass-panel relative z-10 flex max-h-[85dvh] w-full flex-col rounded-t-3xl border-t border-rose-200/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-pop animate-rise dark:border-rose-900/40">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">🌸</span>
                <h2 className="text-base font-bold text-ink">More Sections</h2>
              </div>
              <button
                type="button"
                className="btn-ghost h-11 w-11 !min-h-0 !px-0 rounded-2xl"
                onClick={() => setMoreOpen(false)}
                aria-label="Close more menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pb-3">
              {secondaryItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? 'clay-sakura border-rose-300/60 text-rose-600 dark:text-rose-300 font-bold'
                        : 'border-white/70 bg-surface/90 text-ink shadow-sm hover:bg-rose-50/60 dark:border-white/10'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 text-rose-500" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  openNotifications();
                }}
                className="flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border border-white/70 bg-surface/90 px-3 py-2.5 text-xs font-semibold text-ink shadow-sm hover:bg-rose-50/60 dark:border-white/10"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Bell className="h-4 w-4 shrink-0 text-rose-500" />
                  <span className="truncate">Notifications</span>
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            <div className="border-t border-line/60 pt-3">
              <UserFooter />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
