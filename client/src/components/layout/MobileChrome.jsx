import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Bell, Menu, Plus, X } from 'lucide-react';
import { BOTTOM_ITEMS, NAV_ITEMS } from './navItems.js';
import { Logo, NavList, UserFooter } from './Sidebar.jsx';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

export function MobileTopBar() {
  const [open, setOpen] = useState(false);
  const { unreadCount, openNotifications } = useNotifications();

  return (
    <>
      <header className="glass-nav sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 pt-[env(safe-area-inset-top)] lg:hidden">
        <button
          type="button"
          className="btn-outline h-9 w-9 !min-h-0 !px-0 rounded-xl"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <button
          type="button"
          onClick={openNotifications}
          className="btn-outline relative h-9 w-9 !min-h-0 !px-0 rounded-xl"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4 text-brand" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-[9px] font-bold text-white shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="glass-panel absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col gap-5 rounded-r-3xl px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] shadow-pop animate-rise">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button
                type="button"
                className="btn-ghost h-9 w-9 !min-h-0 !px-0 rounded-xl"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList onNavigate={() => setOpen(false)} />
            </div>
            <UserFooter />
          </div>
        </div>
      )}
    </>
  );
}

export function BottomNav() {
  const { openQuickAdd } = useQuickAdd();
  const items = BOTTOM_ITEMS.map((to) => NAV_ITEMS.find((n) => n.to === to));
  const link = ({ to, label, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
          isActive ? 'text-brand' : 'text-muted hover:text-ink'
        }`
      }
    >
      <Icon className="h-5 w-5" />
      {label.replace('Daily ', '').replace('Countdown Wall', 'Wall')}
    </NavLink>
  );

  return (
    <nav
      className="glass-nav fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Quick navigation"
    >
      {items.slice(0, 2).map(link)}
      <div className="relative flex flex-1 items-start justify-center">
        <button
          type="button"
          onClick={() => openQuickAdd('smart')}
          className="absolute -top-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-white shadow-[0_10px_24px_-6px_rgb(99_102_241_/_0.6),inset_0_1px_1px_rgb(255_255_255_/_0.45)] transition active:scale-95"
          aria-label="Quick add"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>
      {items.slice(2).map(link)}
    </nav>
  );
}
