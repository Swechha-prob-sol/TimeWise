import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Flame,
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { analyticsApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { Spinner, ErrorState } from '../components/ui/States.jsx';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => analyticsApi.get(), []);

  if (loading && !data) return <Spinner label="Analyzing your productivity telemetry..." />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const { goals, tasks, streaks, heatmap, weekly, categories, dailyRecords } = data;

  // Streak badge tier
  const getStreakTier = (s) => {
    if (s >= 30) return { label: 'Legendary (30+ Days)', color: 'text-purple-600 bg-purple-50 dark:text-purple-300 dark:bg-purple-900/30' };
    if (s >= 15) return { label: 'Master (15+ Days)', color: 'text-orange-600 bg-orange-50 dark:text-orange-300 dark:bg-orange-900/30' };
    if (s >= 7) return { label: 'Champion (7+ Days)', color: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-900/30' };
    if (s >= 3) return { label: 'Consistent (3+ Days)', color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-900/30' };
    return { label: 'Building Momentum', color: 'text-muted bg-subtle' };
  };

  const streakTier = getStreakTier(streaks.current);

  // Heatmap helper for cell colors
  const getCellColor = (count, pct) => {
    if (count === 0) return 'bg-subtle/80 hover:ring-1 hover:ring-line';
    if (pct >= 100) return 'bg-emerald-500 shadow-sm';
    if (pct >= 66) return 'bg-emerald-400';
    if (pct >= 33) return 'bg-emerald-300 dark:bg-emerald-600';
    return 'bg-emerald-200 dark:bg-emerald-800';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-indigo-500" />
            <h1 className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 sm:text-2xl">
              Productivity Analytics
            </h1>
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Ground-truth telemetry, activity heatmaps, and accountability records powered by your actual tasks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold shadow-neu ${streakTier.color}`}>
            <Award className="h-4 w-4" />
            {streakTier.label}
          </span>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="clay-card-interactive clay-peach p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Current Streak</span>
            <Flame className="h-4 w-4 text-orange-500 animate-pulse" />
          </div>
          <p className="text-2xl font-bold text-ink">{streaks.current} <span className="text-xs font-normal text-muted">days</span></p>
          <p className="text-[10px] text-muted">Longest: {streaks.longest} days</p>
        </div>

        <div className="clay-card-interactive clay-mint p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Goals Done</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-500">{goals.completed}</p>
          <p className="text-[10px] text-muted">Total: {goals.total} goals</p>
        </div>

        <div className="clay-card-interactive clay-blue p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Pending Goals</span>
            <Clock className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-ink">{goals.pending}</p>
          <p className="text-[10px] text-muted">{goals.overdue} overdue</p>
        </div>

        <div className="clay-card-interactive clay-lavender p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Tasks Done</span>
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-ink">{tasks.completed}</p>
          <p className="text-[10px] text-muted">Total: {tasks.total} tasks</p>
        </div>

        <div className="clay-card-interactive p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Task Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-ink">{tasks.completion_rate}%</p>
          <p className="text-[10px] text-muted">Completion rate</p>
        </div>

        <div className="clay-card-interactive p-4 space-y-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">On-Time Rate</span>
            <Award className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{goals.on_time_rate}%</p>
          <p className="text-[10px] text-muted">On-time goal finishes</p>
        </div>
      </div>

      {/* GitHub-style Activity Heatmap (Last 180 Days) */}
      <div className="clay-card p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div>
            <h2 className="text-base font-bold text-ink">Daily Activity Heatmap</h2>
            <p className="text-xs text-muted">Consistency over the last 180 days (green indicates completed planned tasks).</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-sm bg-subtle" />
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-800" />
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            <span>100% Done</span>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1 min-w-[680px]">
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.completed}/${cell.planned} completed (${cell.pct}%)`}
                className={`h-3 w-3 rounded-sm transition-transform hover:scale-125 cursor-pointer ${getCellColor(
                  cell.completed,
                  cell.pct,
                )}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Weekly Productivity Trend */}
        <div className="clay-card p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-ink">Weekly Task Velocity</h2>
            <p className="text-xs text-muted">Tasks planned vs tasks completed over the last 8 weeks.</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="label" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(20, 23, 31, 0.95)',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="planned" fill="#6366f1" name="Planned Tasks" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" fill="#10b981" name="Completed Tasks" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="clay-card p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-ink">Category Focus Breakdown</h2>
            <p className="text-xs text-muted">Distribution of goals and activities across domains.</p>
          </div>
          <div className="h-64 w-full">
            {categories.length === 0 ? (
              <div className="grid h-full place-items-center text-xs text-muted">No category data recorded yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories.map((c) => ({
                      name: c.name,
                      value: Number(c.goals_count) + Number(c.tasks_count),
                      color: c.color,
                    })).filter((c) => c.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    paddingAngle={3}
                  >
                    {categories.map((c, i) => (
                      <Cell key={`cell-${i}`} fill={c.color || '#6366f1'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(20, 23, 31, 0.95)',
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '16px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Daily Accountability System Log Table */}
      <div className="clay-card p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-ink">Daily Accountability Log (Last 30 Days)</h2>
          <p className="text-xs text-muted">
            End-of-day audit records calculated from actual daily tasks and stored in PostgreSQL.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line/60 text-muted">
                <th className="py-2.5 px-3 font-bold">Date</th>
                <th className="py-2.5 px-3 font-bold">Planned</th>
                <th className="py-2.5 px-3 font-bold">Completed</th>
                <th className="py-2.5 px-3 font-bold">Pending</th>
                <th className="py-2.5 px-3 font-bold">Overdue</th>
                <th className="py-2.5 px-3 font-bold">Completion %</th>
                <th className="py-2.5 px-3 font-bold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {dailyRecords.map((r) => {
                const isPerfect = r.planned > 0 && r.completed === r.planned;
                const isZero = r.planned === 0;
                return (
                  <tr key={r.day} className="hover:bg-subtle/50 transition">
                    <td className="py-2.5 px-3 font-semibold text-ink">{r.day}</td>
                    <td className="py-2.5 px-3 text-muted">{r.planned}</td>
                    <td className="py-2.5 px-3 font-bold text-emerald-500">{r.completed}</td>
                    <td className="py-2.5 px-3 text-muted">{r.pending}</td>
                    <td className="py-2.5 px-3 text-red-500 font-bold">{r.overdue}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-subtle">
                          <div
                            className={`h-full rounded-full ${
                              r.completion_pct === 100 ? 'bg-emerald-500' : 'bg-brand'
                            }`}
                            style={{ width: `${r.completion_pct}%` }}
                          />
                        </div>
                        <span className="font-bold text-ink">{r.completion_pct}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {isPerfect ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                          ✓ Perfect Day
                        </span>
                      ) : isZero ? (
                        <span className="text-[10px] text-muted">No planned tasks</span>
                      ) : (
                        <span className="text-[10px] text-muted">
                          {r.completed}/{r.planned} finished
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
