import { useState } from 'react';
import { ChefHat, Lock, Mail, User, Phone, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password, phone.trim());
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell customer-auth-shell customer-auth">
      <main className="customer-auth-card">
        <a className="customer-auth-brand" href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
          <img src="/logo.png" alt="" />
          <span><strong>neche's kitchen</strong><small>CUSTOMER ACCOUNT</small></span>
        </a>
        <div className="customer-auth-heading">
          <span>JOIN THE KITCHEN</span>
          <h1>Create your account</h1>
          <p>Track orders, earn loyalty points and check out faster.</p>
        </div>
        <form className="customer-auth-form" onSubmit={submit}>
          <label><span>Full name</span><div><User size={16} /><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" /></div></label>
          <label><span>Phone number</span><div><Phone size={16} /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0800 000 0000" autoComplete="tel" /></div></label>
          <label><span>Email address</span><div><Mail size={16} /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div></label>
          <label><span>Password</span><div><Lock size={16} /><input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" /></div></label>
          {error && <p role="alert" style={{ color: '#f0a35e', margin: 0 }}>{error}</p>}
          <button className="primary-btn" type="submit" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create account'} <ArrowRight size={16} />
          </button>
        </form>
        <p style={{ marginTop: 14, fontSize: 13, textAlign: 'center' }}>
          Already have an account?{' '}
          <a href="/login" onClick={(e) => { e.preventDefault(); navigate('/login'); }} style={{ color: '#e9c46a', fontWeight: 700 }}>Sign in</a>
        </p>
        <p style={{ marginTop: 10, fontSize: 13, textAlign: 'center' }}>
          <a href="/reset-password" onClick={(e) => { e.preventDefault(); navigate('/reset-password'); }} style={{ color: '#e9c46a' }}>Forgot your password?</a>
        </p>
      </main>
    </div>
  );
}
