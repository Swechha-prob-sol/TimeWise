import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { QuickAddProvider } from './context/QuickAddContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { SaveStatusProvider } from './context/SaveStatusContext.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { Spinner } from './components/ui/States.jsx';

import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import GoalsPage from './pages/GoalsPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import CountdownWallPage from './pages/CountdownWallPage.jsx';
import UpcomingDeadlinesPage from './pages/UpcomingDeadlinesPage.jsx';
import RoadmapPage from './pages/RoadmapPage.jsx';
import NotesPage from './pages/NotesPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import AIToolsPage from './pages/AIToolsPage.jsx';

function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <NotificationProvider>
      <QuickAddProvider>
        <SaveStatusProvider>
          <AppLayout />
        </SaveStatusProvider>
      </QuickAddProvider>
    </NotificationProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<Protected />}>
        <Route index element={<DashboardPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/ai-tools" element={<AIToolsPage />} />
        <Route path="/countdown-wall" element={<CountdownWallPage />} />
        <Route path="/upcoming" element={<UpcomingDeadlinesPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
