import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const resp = await api.post('/api/auth/login', { email, password });
      const { token, user } = resp.data;
      localStorage.setItem('token', token);
      localStorage.setItem('role', user.role);
      window.dispatchEvent(new StorageEvent('storage', { key: 'token', newValue: token }));
      const path =
        user.role === 'admin' ? '/dashboard/admin' :
        user.role === 'center' ? '/dashboard/center' :
        '/dashboard/user';
      nav(path);
    } catch (e) {
      setError('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page minimal">
      <div className="auth-card minimal">
        <h2 className="auth-title">Sign in</h2>
        <p className="auth-sub">Manage appointments and centers</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="links-row">
            <span className="helper">No account?</span>
            <div style={{ display: 'flex', gap: 10 }}>
              <a className="pill" href="/register/user">User Register</a>
              <a className="pill" href="/register/center">Center Register</a>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary btn-pill">
            {loading ? 'Signing in…' : 'Login'}
          </button>
          {error && <div className="helper" style={{ color: 'crimson' }}>{error}</div>}
        </form>
      </div>
    </div>
  );
}
