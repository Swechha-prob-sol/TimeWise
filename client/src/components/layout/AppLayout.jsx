import { Outlet } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Sidebar from './Sidebar.jsx';
import { BottomNav, MobileTopBar } from './MobileChrome.jsx';
import QuickAddModal from '../QuickAddModal.jsx';
import { useQuickAdd } from '../../context/QuickAddContext.jsx';

export default function AppLayout() {
  const { openQuickAdd } = useQuickAdd();
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>
      {/* Desktop quick-add button (phones use the centre button in the bottom nav). */}
      <button
        onClick={() => openQuickAdd('task')}
        className="fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-medium text-white shadow-pop transition hover:opacity-90 active:scale-95 dark:text-bg lg:flex"
      >
        <Plus className="h-4 w-4" /> Quick add
      </button>
      <BottomNav />
      <QuickAddModal />
    </div>
  );
}
