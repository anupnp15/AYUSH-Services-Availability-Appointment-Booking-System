import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function RegisterUser() {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/register', { name, email, password, role: 'user' });
      nav('/login');
    } catch {
      setError('Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page minimal">
      <div className="auth-card minimal">
        <h2 className="auth-title">Create your account</h2>
        <p className="auth-sub">Join to book appointments and track your visits</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label className="label">Full name</label>
            <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary btn-pill">
            {loading ? 'Creating…' : 'Register'}
          </button>
          {error && <div className="helper" style={{ color: 'crimson' }}>{error}</div>}
        </form>
      </div>
    </div>
  );
}
