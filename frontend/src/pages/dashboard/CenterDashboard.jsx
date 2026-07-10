import { useEffect, useState, useMemo } from 'react';
import api from '../../api';

export default function CenterDashboard() {
  const [centerId, setCenterId] = useState('');
  const [centers, setCenters] = useState([]);
  const [docName, setDocName] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [weekday, setWeekday] = useState(1);
  const [slot1Start, setSlot1Start] = useState('');
  const [slot1End, setSlot1End] = useState('');
  const [slot2Start, setSlot2Start] = useState('');
  const [slot2End, setSlot2End] = useState('');
  const [bookings, setBookings] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [allDays, setAllDays] = useState(false);
  const [confirmDlg, setConfirmDlg] = useState(null);
  const [leaveDateByDoc, setLeaveDateByDoc] = useState({});
  const leaveMinDate = useMemo(() => {
    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    base.setDate(base.getDate() + 3);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  function currentCenter() {
    return centers.find(c => c._id === centerId) || {};
    }
  function currentCategory() {
    const c = currentCenter();
    const fromService = Array.isArray(c.services) && c.services[0] ? c.services[0].category : '';
    return c.category || fromService || '';
  }

  async function addDoctor(e) {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const spec = currentCategory() || 'Ayurveda';
    await api.post('/api/doctors', { name: docName, specialization: spec, centerId }, { headers });
    setDocName('');
    await loadDoctors(centerId);
  }

  async function addAvailability(e) {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const resp = await api.get(`/api/doctors/${doctorId}`);
    const avail = resp.data?.availability || [];
    const day = Number(weekday);
    const idx = avail.findIndex(a => a.weekday === day);
    function buildRange(s, e) {
      const a = (s || '').trim();
      const b = (e || '').trim();
      if (!a || !b) return '';
      return `${a}-${b}`;
    }
    const r1 = buildRange(slot1Start, slot1End);
    const r2 = buildRange(slot2Start, slot2End);
    const newSlots = Array.from(new Set([r1, r2].filter(Boolean))).slice(0, 2);
    if (allDays) {
      for (let d = 0; d < 7; d++) {
        const i = avail.findIndex(a => a.weekday === d);
        if (i >= 0) {
          avail[i].slots = newSlots;
        } else {
          avail.push({ weekday: d, slots: newSlots });
        }
      }
    } else {
      if (idx >= 0) {
        avail[idx].slots = newSlots;
      } else {
        avail.push({ weekday: day, slots: newSlots });
      }
    }
    await api.put(`/api/doctors/${doctorId}`, { availability: avail }, { headers });
    await loadDoctors(centerId);
  }

  async function loadBookings() {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const resp = await api.get('/api/appointments/center', { headers });
    setBookings(resp.data || []);
  }

  async function loadCenters() {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const resp = await api.get('/api/centers/mine', { headers });
    setCenters(resp.data || []);
    if (!centerId && resp.data && resp.data[0]) setCenterId(resp.data[0]._id);
  }

  async function loadDoctors(cid) {
    if (!cid) return;
    const resp = await api.get(`/api/doctors?centerId=${cid}`);
    setDoctors(resp.data || []);
  }

  useEffect(() => { loadBookings(); loadCenters(); }, []);
  useEffect(() => { loadDoctors(centerId); }, [centerId]);

  async function toggleLeave(docId, current) {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    await api.put(`/api/doctors/${docId}`, { onLeave: !current }, { headers });
    await loadDoctors(centerId);
  }

  function add30(t) {
    const m = String(t || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return '';
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    let total = h * 60 + min + 30;
    total = ((total % (24 * 60)) + (24 * 60)) % (24 * 60);
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function halfHourValues() {
    const out = [''];
    for (let h = 0; h < 24; h++) {
      out.push(`${String(h).padStart(2, '0')}:00`);
      out.push(`${String(h).padStart(2, '0')}:30`);
    }
    return out;
  }
  const halfHours = halfHourValues();

  function format12(v) {
    if (!v) return 'Select';
    const m = String(v).match(/^(\d{2}):(\d{2})$/);
    if (!m) return v;
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    const hh = String(h).padStart(2, '0');
    return `${hh}:${min} ${ap}`;
  }

  function handleWeekdayChange(e) {
    const day = Number(e.target.value);
    setWeekday(day);
    const doc = doctors.find(d => d._id === doctorId);
    if (doc) {
      const entry = (doc.availability || []).find(a => a.weekday === day);
      function normalizeTime(t) {
        const v = (t || '').trim().toLowerCase();
        const m = v.match(/^(\d{1,2}):(\d{2})(\s*(am|pm))?$/i);
        if (!m) return '';
        let h = parseInt(m[1], 10);
        const min = m[2];
        const ap = (m[4] || '').toLowerCase();
        if (ap === 'am') {
          if (h === 12) h = 0;
        } else if (ap === 'pm') {
          if (h !== 12) h = h + 12;
        }
        const hh = String(h).padStart(2, '0');
        return `${hh}:${min}`;
        }
      function splitRange(r) {
        if (!r) return ['', ''];
        const parts = r.split('-').map(s => s.trim());
        if (parts.length !== 2) return ['', ''];
        return [normalizeTime(parts[0]), normalizeTime(parts[1])];
      }
      const r1 = entry?.slots?.[0] || '';
      const r2 = entry?.slots?.[1] || '';
      const [a1, b1] = splitRange(r1);
      const [a2, b2] = splitRange(r2);
      setSlot1Start(a1);
      setSlot1End(b1);
      setSlot2Start(a2);
      setSlot2End(b2);
    } else {
      setSlot1Start('');
      setSlot1End('');
      setSlot2Start('');
      setSlot2End('');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0 }}>Center Dashboard</h2>
          <div style={{ color: '#6b7280', fontSize: 14 }}>Manage services, doctors, availability and bookings</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 14, color: '#374151' }}>Center</label>
          <input
            className="input"
            readOnly
            value={centers.find(c => c._id === centerId)?.centerName || ''}
            style={{ minWidth: 220 }}
          />
          <label style={{ fontSize: 14, color: '#374151', marginLeft: 8 }}>Category</label>
          <input
            className="input"
            readOnly
            value={currentCategory()}
            style={{ minWidth: 180 }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 16 }}>
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Add Doctor</div>
            <form onSubmit={addDoctor} style={{ display: 'grid', gap: 10 }}>
              <div className="field">
                <label className="label">For center</label>
                <input className="input" value={centers.find(c => c._id === centerId)?.centerName || ''} readOnly />
              </div>
              <div className="field">
                <label className="label">Doctor name</label>
                <input className="input" placeholder="e.g. Dr. Meera Singh" value={docName} onChange={(e) => setDocName(e.target.value)} required />
              </div>
              <div>
                <button className="btn btn-primary">Add Doctor</button>
              </div>
            </form>
          </div>

          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Manage Availability</div>
            <form onSubmit={addAvailability} style={{ display: 'grid', gap: 10 }}>
              <div className="field">
                <label className="label">Doctor</label>
                <select
                  className="input"
                  value={doctorId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setDoctorId(id);
                    const doc = doctors.find(d => d._id === id);
                    if (doc) {
                      const entry = (doc.availability || []).find(a => a.weekday === Number(weekday));
                      function normalizeTime(t) {
                        const v = (t || '').trim().toLowerCase();
                        const m = v.match(/^(\d{1,2}):(\d{2})(\s*(am|pm))?$/i);
                        if (!m) return '';
                        let h = parseInt(m[1], 10);
                        const min = m[2];
                        const ap = (m[4] || '').toLowerCase();
                        if (ap === 'am') {
                          if (h === 12) h = 0;
                        } else if (ap === 'pm') {
                          if (h !== 12) h = h + 12;
                        }
                        const hh = String(h).padStart(2, '0');
                        return `${hh}:${min}`;
                      }
                      function splitRange(r) {
                        if (!r) return ['', ''];
                        const parts = r.split('-').map(s => s.trim());
                        if (parts.length !== 2) return ['', ''];
                        return [normalizeTime(parts[0]), normalizeTime(parts[1])];
                      }
                      const r1 = entry?.slots?.[0] || '';
                      const r2 = entry?.slots?.[1] || '';
                      const [a1, b1] = splitRange(r1);
                      const [a2, b2] = splitRange(r2);
                      setSlot1Start(a1);
                      setSlot1End(b1);
                      setSlot2Start(a2);
                      setSlot2End(b2);
                    } else {
                      setSlot1Start('');
                      setSlot1End('');
                      setSlot2Start('');
                      setSlot2End('');
                    }
                  }}
                  required
                >
                  <option value="">Select a doctor</option>
                  {doctors.map(d => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label">Apply</label>
                <label className="pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={allDays}
                    onChange={(e) => setAllDays(e.target.checked)}
                  />
                  Same timing for all days
                </label>
              </div>
              <div className="row">
                {!allDays && (
                  <div className="field" style={{ flex: 1 }}>
                    <label className="label">Weekday</label>
                    <select className="input" value={weekday} onChange={handleWeekdayChange}>
                      <option value={0}>Sunday</option><option value={1}>Monday</option><option value={2}>Tuesday</option>
                      <option value={3}>Wednesday</option><option value={4}>Thursday</option><option value={5}>Friday</option><option value={6}>Saturday</option>
                    </select>
                  </div>
                )}
                <div className="field" style={{ flex: 1 }}>
                  <label className="label">Slot 1</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      className="input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={slot1Start}
                      onChange={(e) => setSlot1Start(e.target.value)}
                    >
                      {halfHours.map(v => <option key={`s1-${v}`} value={v}>{format12(v)}</option>)}
                    </select>
                    <span style={{ alignSelf: 'center' }}>to</span>
                    <select
                      className="input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={slot1End}
                      onChange={(e) => setSlot1End(e.target.value)}
                    >
                      {halfHours.map(v => <option key={`s1e-${v}`} value={v}>{format12(v)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label className="label">Slot 2</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      className="input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={slot2Start}
                      onChange={(e) => setSlot2Start(e.target.value)}
                    >
                      {halfHours.map(v => <option key={`s2-${v}`} value={v}>{format12(v)}</option>)}
                    </select>
                    <span style={{ alignSelf: 'center' }}>to</span>
                    <select
                      className="input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={slot2End}
                      onChange={(e) => setSlot2End(e.target.value)}
                    >
                      {halfHours.map(v => <option key={`s2e-${v}`} value={v}>{format12(v)}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <button className="btn btn-primary">Save Availability</button>
              </div>
            </form>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Bookings</div>
            <div style={{ display: 'grid', gap: 10 }}>
              {bookings.map(b => (
                <div key={b._id} className="item-soft">
                  <div style={{ fontWeight: 600 }}>{b.centerId?.centerName}</div>
                  <div style={{ color: '#374151', marginTop: 4 }}>{b.date} {b.timeSlot} — Dr. {b.doctorId?.name} — {b.userId?.name}</div>
                  <div style={{ marginTop: 6, fontSize: 13, color: '#6b7280' }}>Status: {b.status}</div>
                </div>
              ))}
              {bookings.length === 0 && <p>No bookings yet.</p>}
            </div>
          </div>

          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Doctors</div>
            <div style={{ display: 'grid', gap: 10 }}>
              {doctors.map(d => (
                <div key={d._id} className="item-soft">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          background: 'linear-gradient(135deg,#f5f5f5,#e5e7eb)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#374151',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          fontSize: 12,
                        }}
                      >
                        {(d.name || 'D').charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, lineHeight: 1 }}>{d.name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 999,
                              background: d.onLeave ? '#ef4444' : '#10b981',
                            }}
                          />
                          <span style={{ fontSize: 12, color: '#6b7280' }}>{d.specialization}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {(() => {
                        const statusDate = leaveDateByDoc[d._id] || new Date().toISOString().slice(0,10);
                        const isDateControlled = Array.isArray(d.leaveDates) && d.leaveDates.includes(statusDate);
                        const isOnLeave = (d.onLeave === true) || isDateControlled;
                        return (
                          <div className="segmented" title={isDateControlled ? `On leave on ${statusDate}` : ''}>
                            <button
                              type="button"
                              // onClick={() => { if (!isDateControlled && d.onLeave) toggleLeave(d._id, d.onLeave); }}
                              style={{
                                padding: '2px 8px',
                                fontSize: 12,
                                background: !isOnLeave ? '#10b981' : 'transparent',
                                color: !isOnLeave ? '#fff' : '#374151',
                                border: 'none',
                                // cursor: (!isDateControlled && isOnLeave) ? 'pointer' : 'default',
                                opacity: isDateControlled ? .8 : 1,
                              }}
                              aria-pressed={!isOnLeave}
                              disabled={isDateControlled}
                            >
                              Active
                            </button>
                            <button
                              type="button"
                              // onClick={() => { if (!isDateControlled && !d.onLeave) toggleLeave(d._id, d.onLeave); }}
                              style={{
                                padding: '2px 8px',
                                fontSize: 12,
                                background: isOnLeave ? '#ef4444' : 'transparent',
                                color: isOnLeave ? '#fff' : '#374151',
                                border: 'none',
                                borderLeft: '1px solid transparent',
                                // cursor: (!isDateControlled && !isOnLeave) ? 'pointer' : 'default',
                                opacity: isDateControlled ? .9 : 1,
                              }}
                              aria-pressed={isOnLeave}
                              disabled={isDateControlled}
                            >
                              On leave
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                  {Array.isArray(d.availability) && d.availability.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {d.availability.flatMap((a) => {
                        const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
                        const day = names[a.weekday] ?? `W${a.weekday}`;
                        return (a.slots || []).map((s, idx) => (
                          <span key={`${a.weekday}-${idx}-${s}`} className="chip" style={{ padding: '4px 10px', fontSize: 12 }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                              <path d="M12 7v5l4 2" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" stroke="#6b7280" strokeWidth="2" fill="none"/>
                            </svg>
                            <span>{day} • {s}</span>
                          </span>
                        ));
                      })}
                    </div>
                  )}
                  <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                    <div className="field">
                      <label className="label">Mark leave on date</label>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          className="input"
                          type="date"
                          lang="en-GB"
                          min={leaveMinDate}
                          value={leaveDateByDoc[d._id] || ''}
                          onChange={(e) => setLeaveDateByDoc(prev => ({ ...prev, [d._id]: e.target.value }))}
                          style={{ maxWidth: 180 }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={!leaveDateByDoc[d._id] || (leaveDateByDoc[d._id] < leaveMinDate)}
                          onClick={async () => {
                            if (!leaveDateByDoc[d._id] || leaveDateByDoc[d._id] < leaveMinDate) return;
                            const token = localStorage.getItem('token');
                            const headers = token ? { Authorization: `Bearer ${token}` } : {};
                            await api.post(`/api/doctors/${d._id}/leave`, { date: leaveDateByDoc[d._id] }, { headers });
                            setLeaveDateByDoc(prev => ({ ...prev, [d._id]: '' }));
                            await loadDoctors(centerId);
                          }}
                        >
                          Add Leave
                        </button>
                      </div>
                    </div>
                    {Array.isArray(d.leaveDates) && d.leaveDates.length > 0 && (
                      <div className="mini-pane">
                        <div className="label" style={{ marginBottom: 6 }}>Leave days</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {d.leaveDates.map(ld => (
                            <span key={`${d._id}-${ld}`} className="chip" style={{ padding: '4px 10px', fontSize: 12, background: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }}>
                              <span>{ld}</span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                title="Remove"
                                onClick={async () => {
                                  const token = localStorage.getItem('token');
                                  const headers = token ? { Authorization: `Bearer ${token}` } : {};
                                  await api.delete(`/api/doctors/${d._id}/leave?date=${encodeURIComponent(ld)}`, { headers });
                                  await loadDoctors(centerId);
                                }}
                                style={{ padding: '0 6px', marginLeft: 6 }}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {doctors.length === 0 && <p>No doctors yet.</p>}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-danger btn-sm"
              style={{height: '32px'}}
              onClick={() => {
                setConfirmDlg({
                  title: 'Delete your center account?',
                  body: 'All your centers, doctors and their bookings will be permanently removed. This cannot be undone.',
                  actionLabel: 'Delete account',
                  onConfirm: async () => {
                    const token = localStorage.getItem('token');
                    const headers = token ? { Authorization: `Bearer ${token}` } : {};
                    try {
                      await api.delete('/api/auth/me', { headers });
                    } finally {
                      localStorage.removeItem('token');
                      localStorage.removeItem('role');
                      window.location.href = '/login';
                    }
                  }
                });
              }}
            >
              Delete My Account
            </button>
          </div>
        </div>
      </div>
      {confirmDlg && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="center-del-title">
          <div className="modal-backdrop" onClick={() => setConfirmDlg(null)} />
          <div className="modal-card">
            <h3 id="center-del-title" style={{ margin: '0 0 6px', fontWeight: 700 }}>{confirmDlg.title}</h3>
            <p className="helper" style={{ margin: '0 0 12px' }}>{confirmDlg.body}</p>
            <div className="btn-row">
              <button type="button" className="btn btn-danger btn-sm" onClick={async () => { await confirmDlg.onConfirm(); setConfirmDlg(null); }}>
                {confirmDlg.actionLabel}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDlg(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
