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
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <button className="btn-ghost -ml-2 h-10 w-10 !px-0" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <button
          onClick={openNotifications}
          className="btn-ghost -mr-2 relative h-10 w-10 !px-0"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col gap-5 bg-surface px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] shadow-pop animate-rise">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button className="btn-ghost h-9 w-9 !min-h-0 !px-0" onClick={() => setOpen(false)} aria-label="Close menu">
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
        `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          isActive ? 'text-brand' : 'text-muted'
        }`
      }
    >
      <Icon className="h-5 w-5" />
      {label.replace('Daily ', '').replace('Countdown Wall', 'Wall')}
    </NavLink>
  );

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Quick navigation"
    >
      {items.slice(0, 2).map(link)}
      <div className="relative flex flex-1 items-start justify-center">
        <button
          onClick={() => openQuickAdd('task')}
          className="absolute -top-5 grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-pop transition active:scale-95 dark:text-bg"
          aria-label="Quick add"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>
      {items.slice(2).map(link)}
    </nav>
  );
}
