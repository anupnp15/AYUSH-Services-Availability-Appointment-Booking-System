import { useEffect, useState } from 'react';
import api from '../../api';

export default function UserDashboard() {
  const [appts, setAppts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  function format12Range(range) {
    if (!range) return '';
    const m = String(range).match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
    if (!m) return range;
    function part(hh, mm) {
      let h = parseInt(hh, 10);
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      const h2 = String(h).padStart(2, '0');
      return `${h2}:${mm} ${ap}`;
    }
    return `${part(m[1], m[2])} – ${part(m[3], m[4])}`;
  }
  function formatDate(d) {
    if (!d) return '';
    const date = new Date(`${d}T00:00:00`);
    const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const mons = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${names[date.getDay()]}, ${mons[date.getMonth()]} ${String(date.getDate()).padStart(2,'0')}, ${date.getFullYear()}`;
  }

  async function load() {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    setLoading(true);
    try {
      const resp = await api.get('/api/appointments/my', { headers });
      setAppts(resp.data);
    } catch {
      setMessage('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function cancel(id) {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    await api.put(`/api/appointments/${id}/cancel`, {}, { headers });
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>User Dashboard</h2>
        <span className="helper">{appts.length} appointment{appts.length === 1 ? '' : 's'}</span>
      </div>
      {loading && <p className="helper">Loading…</p>}
      {message && <div className="helper" style={{ color: 'crimson' }}>{message}</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {appts.map(a => (
          <div key={a._id} className="panel" style={{ borderRadius: 12, padding: 14, boxShadow: '0 8px 18px rgba(14,124,102,.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700 }}>{a.centerId?.centerName || 'Center'}</div>
              <span
                style={{
                  fontSize: 12,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: a.status === 'booked' ? '#dcfce7' : '#fde68a',
                  color: a.status === 'booked' ? '#166534' : '#92400e',
                  border: '1px solid #e5e7eb',
                }}
              >
                {a.status}
              </span>
            </div>
            <div style={{ marginTop: 6, color: '#374151' }}>
              <div style={{ fontSize: 13 }}>{formatDate(a.date)}</div>
              <div style={{ fontSize: 14, marginTop: 2 }}>
                {format12Range(a.timeSlot)} — Dr. {a.doctorId?.name}
              </div>
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
              <a href={`/centers/${a.centerId?._id}`} className="btn btn-outline" style={{ padding: '6px 10px' }}>
                View center
              </a>
              {a.status === 'booked' && (
                <button onClick={() => cancel(a._id)} className="btn btn-primary" style={{ padding: '6px 10px' }}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
        {appts.length === 0 && !loading && <div className="helper">No appointments yet.</div>}
      </div>
      <div className="panel" style={{ marginTop: 20, borderRadius: 12, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Profile</h3>
        <p className="helper">Basic profile section placeholder.</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-danger"
            onClick={async () => {
              if (!window.confirm('Delete your account? All your bookings will be removed. This cannot be undone.')) return;
              const token = localStorage.getItem('token');
              const headers = token ? { Authorization: `Bearer ${token}` } : {};
              try {
                await api.delete('/api/auth/me', { headers });
              } finally {
                localStorage.removeItem('token');
                localStorage.removeItem('role');
                window.location.href = '/login';
              }
            }}
          >
            Delete My Account
          </button>
        </div>
      </div>
    </div>
  );
}
