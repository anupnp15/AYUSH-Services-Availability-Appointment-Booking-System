import { useEffect, useState } from 'react';
import api from '../../api';

export default function AdminDashboard() {
  const [centerId, setCenterId] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(false);
  const [centers, setCenters] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingLists, setLoadingLists] = useState(false);
  const [confirmDlg, setConfirmDlg] = useState(null);
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');
  const [me, setMe] = useState(null);

  async function loadPending() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const resp = await api.get('/api/centers/unverified', { headers });
      setPending(resp.data || []);
      if (!centerId && resp.data && resp.data[0]) setCenterId(resp.data[0]._id);
    } finally {
      setLoading(false);
    }
  }

  async function loadLists() {
    setLoadingLists(true);
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [cResp, uResp] = await Promise.all([
        api.get('/api/centers/all', { headers }),
        api.get('/api/users', { headers }),
      ]);
      setCenters(cResp.data || []);
      setUsers(uResp.data || []);
    } finally {
      setLoadingLists(false);
    }
  }

  async function toggleDisable(id, nextState) {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    await api.put(`/api/centers/${id}`, { disabled: nextState }, { headers });
    await loadLists();
  }
  async function performDeleteCenter(id) {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    await api.delete(`/api/centers/${id}`, { headers });
    await loadLists();
  }
  async function performDeleteUser(id) {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    await api.delete(`/api/users/${id}`, { headers });
    await loadLists();
  }
  function deleteCenter(center) {
    setConfirmDlg({
      title: 'Delete center?',
      body: `This will permanently remove "${center.centerName}", its doctors and all related appointments.`,
      actionLabel: 'Delete center',
      onConfirm: async () => {
        await performDeleteCenter(center._id);
        setConfirmDlg(null);
      },
    });
  }
  function deleteUser(user) {
    const extra = user.role === 'center'
      ? ' Their centers, doctors and related appointments will also be removed.'
      : ' Related appointments will also be removed.';
    setConfirmDlg({
      title: 'Delete user?',
      body: `This will permanently remove "${user.name}" (${user.email}).${extra}`,
      actionLabel: 'Delete user',
      onConfirm: async () => {
        await performDeleteUser(user._id);
        setConfirmDlg(null);
      },
    });
  }

  async function submitAddAdmin(e) {
    e.preventDefault();
    setAddError('');
    if (!adminName || !adminEmail || !adminPass) {
      setAddError('All fields are required');
      return;
    }
    try {
      setAddLoading(true);
      await api.post('/api/auth/register', {
        name: adminName,
        email: adminEmail,
        password: adminPass,
        role: 'admin',
      });
      setAddLoading(false);
      setAddAdminOpen(false);
      setAdminName('');
      setAdminEmail('');
      setAdminPass('');
      await loadLists();
    } catch (err) {
      setAddLoading(false);
      setAddError('Failed to add admin');
    }
  }

  useEffect(() => {
    loadPending();
    loadLists();
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const resp = await api.get('/api/auth/me', { headers });
        setMe(resp.data);
      } catch {
        setMe(null);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verify(e) {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await api.put(`/api/centers/${centerId}`, { verified: true }, { headers });
      setMessage('Center verified');
      setCenterId('');
      await loadPending();
      await loadLists();
    } catch {
      setMessage('Failed to verify');
    }
  }

  return (
    <div>
      <h2>Admin Dashboard</h2>
      <form onSubmit={verify} style={{ display: 'grid', gap: 8, maxWidth: 520 }}>
        <strong>Verify Center</strong>
        <div className="field">
          <label className="label">Unverified centers</label>
          <select className="input" value={centerId} onChange={(e) => setCenterId(e.target.value)} required>
            <option value="">Select center</option>
            {pending.map((c) => (
              <option key={c._id} value={c._id}>
                {c.centerName} {c.category ? `— ${c.category}` : ''} {c.location?.city ? `(${c.location.city})` : ''}
              </option>
            ))}
          </select>
          {loading && <div className="helper">Loading unverified centers…</div>}
          {!loading && pending.length === 0 && <div className="helper">No unverified centers</div>}
        </div>
        <button className="btn btn-primary" disabled={!centerId}>Verify</button>
      </form>
      {message && <p>{message}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
        <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Centers</div>
          {loadingLists && <div className="helper">Loading centers…</div>}
          {!loadingLists && (
            <div style={{ display: 'grid', gap: 8 }}>
              {centers.map((c) => (
                <div key={c._id} className="item-soft">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.centerName}</div>
                      <div className="helper">{c.location?.city}, {c.location?.state} {c.location?.pincode}</div>
                      <div className="helper">{c.category ? `Category: ${c.category}` : ''}</div>
                      <div className="helper">{c.owner ? `Owner: ${c.owner.name} (${c.owner.email})` : ''}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="badge" style={{
                        background: c.disabled ? '#fee2e2' : (c.verified ? '#dcfce7' : '#fef3c7'),
                        color: c.disabled ? '#991b1b' : (c.verified ? '#065f46' : '#92400e'),
                        borderColor: c.disabled ? '#fecaca' : (c.verified ? '#bbf7d0' : '#fde68a')
                      }}>
                        {c.disabled ? 'Disabled' : (c.verified ? 'Verified' : 'Unverified')}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => toggleDisable(c._id, !c.disabled)}
                        title={c.disabled ? 'Enable center' : 'Disable center'}
                      >
                        {c.disabled ? 'Enable' : 'Disable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => deleteCenter(c)}
                        title="Delete center"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {centers.length === 0 && <div className="helper">No centers</div>}
            </div>
          )}
        </div>
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontWeight: 600 }}>Admin Accounts</div>
              <button type="button" className="btn btn-primary btn-pill" onClick={() => setAddAdminOpen(true)}>Add Admin</button>
            </div>
            {!loadingLists && (
              <div style={{ display: 'grid', gap: 8 }}>
                {users.filter(u => u.role === 'admin').map((u) => (
                  <div key={u._id} className="item-soft">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div className="helper">{u.email}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="badge">{u.role}</span>
                        {(!me || u._id !== me.id) && (
                          <button type="button" className="btn btn-outline" onClick={() => deleteUser(u)} title="Delete admin">Delete</button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {users.filter(u => u.role === 'admin').length === 0 && <div className="helper">No admins</div>}
              </div>
            )}
          </div>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>User Accounts</div>
            {loadingLists && <div className="helper">Loading users…</div>}
            {!loadingLists && (
              <div style={{ display: 'grid', gap: 8 }}>
                {users.filter(u => u.role === 'user').map((u) => (
                  <div key={u._id} className="item-soft">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div className="helper">{u.email}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="badge">{u.role}</span>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => deleteUser(u)}
                          title="Delete user"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {users.filter(u => u.role === 'user').length === 0 && <div className="helper">No users</div>}
              </div>
            )}
          </div>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Center Accounts</div>
            {loadingLists && <div className="helper">Loading centers…</div>}
            {!loadingLists && (
              <div style={{ display: 'grid', gap: 8 }}>
                {users.filter(u => u.role === 'center').map((u) => (
                  <div key={u._id} className="item-soft">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div className="helper">{u.email}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="badge">{u.role}</span>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => deleteUser(u)}
                          title="Delete center account"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {users.filter(u => u.role === 'center').length === 0 && <div className="helper">No center accounts</div>}
              </div>
            )}
          </div>
        </div>
      </div>
      {confirmDlg && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal-backdrop" onClick={() => setConfirmDlg(null)} />
          <div className="modal-card">
            <h3 id="confirm-title" style={{ margin: '0 0 6px', fontWeight: 700 }}>{confirmDlg.title}</h3>
            <p className="helper" style={{ margin: '0 0 12px' }}>{confirmDlg.body}</p>
            <div className="btn-row">
              <button type="button" className="btn btn-danger" onClick={confirmDlg.onConfirm}>{confirmDlg.actionLabel}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmDlg(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {addAdminOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="addadmin-title">
          <div className="modal-backdrop" onClick={() => setAddAdminOpen(false)} />
          <div className="modal-card">
            <h3 id="addadmin-title" style={{ margin: '0 0 6px', fontWeight: 700 }}>Add Admin</h3>
            <form onSubmit={submitAddAdmin} style={{ display: 'grid', gap: 10 }}>
              <div className="field">
                <label className="label">Full name</label>
                <input className="input" value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="e.g. Priya Sharma" required />
              </div>
              <div className="field">
                <label className="label">Email</label>
                <input className="input" type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="admin@example.com" required />
              </div>
              <div className="field">
                <label className="label">Password</label>
                <input className="input" type="password" value={adminPass} onChange={(e) => setAdminPass(e.target.value)} placeholder="Minimum 6 characters" required />
              </div>
              {addError && <div className="helper" style={{ color: 'crimson' }}>{addError}</div>}
              <div className="btn-row">
                <button type="submit" className="btn btn-primary btn-pill" disabled={addLoading}>{addLoading ? 'Creating…' : 'Create Admin'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setAddAdminOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
