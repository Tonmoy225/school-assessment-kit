'use client';
import { useState } from 'react';
import { api } from './lib';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await api('/auth/login', 'POST', { email, password });
      localStorage.setItem('token', user.token);
      const pages: Record<string, string> = { ADMIN: '/admin', TEACHER: '/teacher' };
      window.location.href = pages[user.role] ?? '/report';
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <main className="login">
      <h1 className="text-center">Sign in to your account</h1>
      <form onSubmit={login} className="mt-4 flex max-w-xs flex-col gap-2">
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
        <p className="text-red-600">{error}</p>
      </form>
    </main>
  );
}
