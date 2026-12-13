import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ErrorNote } from '../components/Feedback';

/** One form for both sign-in and sign-up; `mode` decides the fields and copy. */
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const isLogin = mode === 'login';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-2 md:items-center">
      <section>
        <h1 className="text-4xl font-bold leading-tight">
          {isLogin ? 'Welcome back' : 'Get your first ticket in a minute'}
        </h1>
        <p className="mt-3 max-w-sm text-ink-soft">
          Find concerts, conferences, matches and plays, pick how many seats you need, and keep every
          booking in one place.
        </p>
      </section>

      <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">{isLogin ? 'Log in' : 'Create your account'}</h2>

        {!isLogin && (
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-semibold">
              Name
            </label>
            <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-semibold">
            Email
          </label>
          <input id="email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-semibold">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            required
            minLength={isLogin ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
          {!isLogin && <p className="mt-1 text-xs text-ink-faint">At least 8 characters</p>}
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>

        <p className="text-center text-sm text-ink-soft">
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link className="font-semibold text-stub underline" to={isLogin ? '/register' : '/login'}>
            {isLogin ? 'Create an account' : 'Log in'}
          </Link>
        </p>
      </form>
    </main>
  );
}
