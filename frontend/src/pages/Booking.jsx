import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api';

export default function Booking() {
  const { id } = useParams(); // centerId
  const { search } = useLocation();
  const nav = useNavigate();
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [message, setMessage] = useState('');
  const [doctor, setDoctor] = useState(null);
  const [manualStart, setManualStart] = useState('');
  const [bookedStarts, setBookedStarts] = useState([]);
  const allowedDates = useMemo(() => {
    const d0 = new Date();
    const t0 = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate());
    function addDays(base, n) {
      const d = new Date(base);
      d.setDate(d.getDate() + n);
      return d;
    }
    function ymd(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const da = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${da}`;
    }
    const a0 = ymd(t0);
    const a1 = ymd(addDays(t0, 1));
    const a2 = ymd(addDays(t0, 2));
    return [a0, a1, a2];
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const d = p.get('doctorId');
    if (d) setDoctorId(d);
  }, [search]);

  useEffect(() => {
    async function load() {
      if (!doctorId) return;
      try {
        const resp = await api.get(`/api/doctors/${doctorId}`);
        setDoctor(resp.data);
      } catch {
        setDoctor(null);
      }
    }
    load();
  }, [doctorId]);

  const leaveOnSelectedDate = useMemo(() => {
    if (!doctor || !date) return false;
    if (Array.isArray(doctor.leaveDates) && doctor.leaveDates.includes(String(date))) return true;
    return false;
  }, [doctor, date]);

  useEffect(() => {
    async function loadBooked() {
      if (!doctorId || !date) {
        setBookedStarts([]);
        return;
      }
      try {
        const resp = await api.get(`/api/appointments/booked?doctorId=${doctorId}&date=${encodeURIComponent(date)}`);
        const slots = resp.data?.slots || [];
        const starts = slots.map((s) => String(s).split('-')[0]).filter(Boolean);
        setBookedStarts(starts);
      } catch {
        setBookedStarts([]);
      }
    }
    loadBooked();
  }, [doctorId, date]);

  const weekdaySlots = useMemo(() => {
    if (!doctor || !date) return [];
    if (doctor.onLeave) return [];
    if (leaveOnSelectedDate) return [];
    const weekday = new Date(date).getDay();
    const entry = (doctor.availability || []).find(a => a.weekday === weekday);
    return entry ? (entry.slots || []) : [];
  }, [doctor, date, leaveOnSelectedDate]);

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
  function parseToMinutes(t) {
    // supports "HH:MM" or "HH:MMam/pm"
    const m = String(t || '').trim().match(/^(\d{1,2}):(\d{2})(\s*(am|pm))?$/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = (m[4] || '').toLowerCase();
    if (ap === 'am') {
      if (h === 12) h = 0;
    } else if (ap === 'pm') {
      if (h !== 12) h += 12;
    }
    return h * 60 + min;
  }
  function minutesToHHMM(mins) {
    const m = ((mins % (24 * 60)) + (24 * 60)) % (24 * 60);
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  function expandRangeToStarts(rangeStr) {
    // range examples:
    // "09:00-11:00", "07:00am-01:00pm", "07:00 AM TO 01:00 PM", "14:00 – 16:00"
    let s = String(rangeStr || '').trim();
    // normalize fancy dashes and "to" into a single hyphen
    s = s.replace(/[–—]/g, '-');
    s = s.replace(/\s+to\s+/i, '-');
    const parts = s.split('-').map(p => p.trim());
    if (parts.length !== 2) return [];
    const a = parseToMinutes(parts[0]);
    const b = parseToMinutes(parts[1]);
    if (a == null || b == null) return [];
    const out = [];
    for (let t = a; t + 30 <= b; t += 30) {
      out.push(minutesToHHMM(t));
    }
    return out;
  }
  function halfHourValues() {
    const out = [''];
    for (let h = 0; h < 24; h++) {
      out.push(`${String(h).padStart(2, '0')}:00`);
      out.push(`${String(h).padStart(2, '0')}:30`);
    }
    return out;
  }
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
  const halfHours = halfHourValues();
  const availableStarts = useMemo(() => {
    if (!weekdaySlots || weekdaySlots.length === 0) return [];
    const set = new Set();
    weekdaySlots.forEach(r => {
      expandRangeToStarts(r).forEach(s => set.add(s));
    });
    const filtered = Array.from(set).filter((s) => !bookedStarts.includes(s)).sort();
    return [''].concat(filtered);
  }, [weekdaySlots, bookedStarts]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await api.post('/api/appointments/book', { centerId: id, doctorId, date, timeSlot }, { headers });
      setMessage('Appointment booked');
      setTimeout(() => nav('/'), 1000);
    } catch (e) {
      setMessage('Booking failed');
    }
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="content-toolbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Book Appointment</h2>
        <button type="button" onClick={() => nav(-1)} className="btn btn-ghost btn-sm" title="Go back">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
      </div>

      {doctor && (
        <div className="panel" style={{ borderRadius: 12, padding: 12, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 700 }}>{doctor.name}</div>
              <div style={{ color: '#6b7280', fontSize: 13 }}>{doctor.specialization}</div>
            </div>
            <span
              style={{
                fontSize: 12,
                padding: '2px 8px',
                borderRadius: 999,
                background: doctor.onLeave ? '#fee2e2' : '#dcfce7',
                color: doctor.onLeave ? '#b91c1c' : '#166534',
                border: '1px solid #e5e7eb',
              }}
            >
              {doctor.onLeave ? 'On leave' : 'Available'}
            </span>
          </div>
        </div>
      )}

      <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label className="label">Doctor ID</label>
            <input className="input" placeholder="Doctor ID" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required />
          </div>
          <div className="field">
            <label className="label">Date</label>
            <input
              className="input"
              lang="en-GB"
              type="date"
              value={date}
              onChange={(e) => {
                const v = e.target.value;
                if (!allowedDates.includes(v)) {
                  setDate('');
                  setTimeSlot('');
                  setManualStart('');
                  setMessage('Select today, tomorrow, or day after tomorrow');
                  return;
                }
                setDate(v);
                setTimeSlot('');
                setManualStart('');
              }}
              min={allowedDates[0]}
              max={allowedDates[2]}
              list="date-options"
              required
            />
            {/* <datalist id="date-options">
              {allowedDates.map((d) =>{console.log("d",d);
              })}
            </datalist> */}
          </div>
          {(doctor?.onLeave || leaveOnSelectedDate) ? (
            <div style={{ color: '#b91c1c', background: '#fee2e2', padding: 10, borderRadius: 8 }}>
              {doctor?.onLeave ? 'This doctor is currently on leave. Booking is disabled.' : 'Doctor is on leave on the selected date. Choose another date.'}
            </div>
          ) : availableStarts.length > 1 ? (
            <div className="field">
              <label className="label">Available time</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <select
                  className="input"
                  style={{ flex: 1, minWidth: 0 }}
                  value={manualStart}
                  onChange={(e) => {
                    const v = e.target.value;
                    setManualStart(v);
                    const end = v ? add30(v) : '';
                    setTimeSlot(v && end ? `${v}-${end}` : '');
                  }}
                  required
                >
                  {availableStarts.map(v => <option key={`avail-${v}`} value={v}>{format12(v)}</option>)}
                </select>
                <span style={{ alignSelf: 'center' }}>to</span>
                <input className="input" readOnly value={manualStart ? add30(manualStart) : ''} />
              </div>
              <div className="helper">Only shows free 30‑minute starts for this day</div>
            </div>
          ) : (
            <div className="field">
              <label className="label">Available time</label>
              <div className="helper">No slots available for this date</div>
            </div>
          )}
          <div>
            <button
              type="submit"
              disabled={!!doctor?.onLeave || !doctorId || !date || !timeSlot}
              className="btn btn-primary"
              style={{ opacity: (!!doctor?.onLeave || !doctorId || !date || !timeSlot) ? .7 : 1 }}
            >
              Confirm
            </button>
          </div>
        </form>
      </div>

      {message && <div className="helper" style={{ marginTop: 10 }}>{message}</div>}
    </div>
  );
}
