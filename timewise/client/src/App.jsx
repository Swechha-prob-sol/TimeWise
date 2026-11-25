import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { QuickAddProvider } from './context/QuickAddContext.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { Spinner } from './components/ui/States.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <QuickAddProvider>
      <AppLayout />
    </QuickAddProvider>
  );
}

const placeholders = [
  ['/calendar', 'Your month, week, day and year views with drag-and-drop rescheduling.', ['Monthly, weekly, daily and yearly views', 'Drag and drop to reschedule', 'Category and priority filters']],
  ['/goals', 'Create, edit, duplicate, pause and complete short- and long-term goals.', ['Full goal editor with milestones and notes', 'Reminder settings per goal']],
  ['/tasks', 'Daily tasks with priorities, recurrence and status tracking.', ['Pending, in progress, completed and overdue lanes', 'Daily, weekly, monthly and custom recurrence']],
  ['/countdown-wall', 'Every goal as its own digital watch.', ['Pin, sort and filter countdowns', 'Grid and list views']],
  ['/upcoming', 'Deadlines grouped by Today, Tomorrow, This Week and more.', ['Sorting and filtering', 'Countdown clock on every row']],
  ['/roadmap', 'Break big goals into milestones on a visual timeline.', ['Per-milestone countdowns', 'Automatic goal progress']],
  ['/notes', 'Notes, ideas and quick reminders linked to your goals.', ['Search and pin', 'Convert a note into a task or goal']],
  ['/analytics', 'Charts for goals, productivity and on-time completion.', ['Weekly and monthly productivity', 'Category distribution']],
];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<Protected />}>
        <Route index element={<DashboardPage />} />
        {placeholders.map(([path, description, planned]) => (
          <Route key={path} path={path} element={<PlaceholderPage path={path} description={description} planned={planned} />} />
        ))}
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
