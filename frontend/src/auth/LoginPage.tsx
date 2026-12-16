import { useState } from 'react';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth, roleHome } from '../lib/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(roleHome(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell customer-auth-shell customer-auth">
      <main className="customer-auth-card">
        <a className="customer-auth-brand" href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
          <img src="/logo.png" alt="" />
          <span><strong>neche's kitchen</strong><small>SECURE SIGN-IN</small></span>
        </a>
        <div className="customer-auth-heading">
          <span>ONE ACCOUNT. EVERY ROLE.</span>
          <h1>Welcome back</h1>
          <p>
            Sign in with your account. We will take you to the workspace assigned to you.
          </p>
        </div>
        <form className="customer-auth-form" onSubmit={submit}>
          <label><span>Email address</span><div><Mail size={16} /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div></label>
          <label><span>Password</span><div><Lock size={16} /><input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" /></div></label>
          {error && <p role="alert" style={{ color: '#f0a35e', margin: 0 }}>{error}</p>}
          <button className="primary-btn" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
          </button>
        </form>
        <p style={{ marginTop: 14, fontSize: 13, textAlign: 'center' }}>
          New customer?{' '}
          <a href="/register" onClick={(e) => { e.preventDefault(); navigate('/register'); }} style={{ color: '#e9c46a', fontWeight: 700 }}>Create an account</a>
        </p>
        <p style={{ marginTop: 10, fontSize: 13, textAlign: 'center' }}>
          <a href="/reset-password" onClick={(e) => { e.preventDefault(); navigate('/reset-password'); }} style={{ color: '#e9c46a' }}>Forgot your password?</a>
        </p>
      </main>
    </div>
  );
}
