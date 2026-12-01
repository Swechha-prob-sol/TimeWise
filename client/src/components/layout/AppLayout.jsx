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
        <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 px-3 pb-36 pt-3 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>
      {/* Desktop quick-add button (phones use the floating Cherry Blossom button above bottom nav). */}
      <button
        type="button"
        onClick={() => openQuickAdd('smart')}
        className="fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-rose-400 px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-6px_rgb(244_63_94_/_0.55),inset_0_1px_1px_rgb(255_255_255_/_0.4)] transition hover:brightness-105 active:scale-95 lg:flex"
      >
        <Plus className="h-4 w-4" /> Quick add
      </button>
      <BottomNav />
      <QuickAddModal />
    </div>
  );
}
