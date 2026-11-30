import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from '../components/layout/Sidebar.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
        await register({ ...form, timezone });
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      {/* Soft gradient decorative background orbs */}
      <div className="pointer-events-none absolute -left-28 -top-28 h-96 w-96 rounded-full bg-gradient-to-br from-violet-200/40 to-indigo-200/40 blur-3xl dark:from-violet-900/20 dark:to-indigo-900/20" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-gradient-to-br from-sky-200/40 to-cyan-200/40 blur-3xl dark:from-sky-900/20 dark:to-cyan-900/20" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-gradient-to-br from-emerald-200/30 to-teal-200/30 blur-3xl dark:from-emerald-900/15 dark:to-teal-900/15" />

      <div className="relative z-10 w-full max-w-sm animate-rise">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={submit} className="glass-panel space-y-4 rounded-3xl p-6 shadow-clay sm:p-8">
          <div>
            <h1 className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-xl font-bold text-transparent dark:from-indigo-400 dark:to-violet-400">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              {isRegister ? 'Start planning goals with live countdowns.' : 'Sign in to your command centre.'}
            </p>
          </div>

          {isRegister && (
            <div>
              <label className="label" htmlFor="name">Name</label>
              <input id="name" className="input" value={form.name} onChange={set('name')} required maxLength={80} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" value={form.email} onChange={set('email')} required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={form.password}
              onChange={set('password')}
              required
              minLength={isRegister ? 8 : 1}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
            {isRegister && <p className="mt-1 text-[11px] text-muted">At least 8 characters.</p>}
          </div>

          {error && (
            <p className="rounded-xl border border-red-200/60 bg-red-50/80 px-3 py-2 text-xs text-red-600 dark:border-red-500/25 dark:bg-red-900/20 dark:text-red-300" role="alert">
              {error}
            </p>
          )}

          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-muted">
          {isRegister ? 'Already have an account? ' : 'New to TimeWise? '}
          <Link className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  );
}
