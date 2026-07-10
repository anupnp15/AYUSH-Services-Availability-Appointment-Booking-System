import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import LocationPicker from '../components/LocationPicker.jsx';

export default function RegisterCenter() {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [centerName, setCenterName] = useState('');
  const [category, setCategory] = useState('Ayurveda');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateI, setStateI] = useState('');
  const [pincode, setPincode] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('center_latlng');
      if (raw) {
        const v = JSON.parse(raw);
        if (typeof v.lat === 'string') setLat(v.lat);
        if (typeof v.lng === 'string') setLng(v.lng);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('center_latlng', JSON.stringify({ lat, lng }));
    } catch {}
  }, [lat, lng]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const reg = await api.post('/api/auth/register', { name, email, password, role: 'center' });
      const token = reg.data.token;
      const headers = { Authorization: `Bearer ${token}` };
      const location = { city, state: stateI, pincode };
      const geo = lat && lng ? { type: 'Point', coordinates: [Number(lng), Number(lat)] } : undefined;
      await api.post('/api/centers', { centerName, address, category, location, geo }, { headers });
      localStorage.setItem('token', token);
      localStorage.setItem('role', 'center');
      window.dispatchEvent(new StorageEvent('storage', { key: 'token', newValue: token }));
      nav('/dashboard/center');
    } catch {
      setError('Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page minimal">
      <div className="auth-card minimal" style={{ maxWidth: 900 }}>
        <h2 className="auth-title">Register your center</h2>
        <p className="auth-sub">Create an owner account and add your center details</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          <div className="form-group">
            <div className="section-title">Owner details</div>
            <div className="row">
              <div className="field">
                <label className="label">Full name</label>
                <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label className="label">Password</label>
              <input className="input" type="password" placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <div className="section-title">Center details</div>
            <div className="row">
              <div className="field">
                <label className="label">Center name</label>
                <input className="input" placeholder="Center name" value={centerName} onChange={(e) => setCenterName(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label">Pincode</label>
                <input className="input" placeholder="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label className="label">Address</label>
              <input className="input" placeholder="Street, area" value={address} onChange={(e) => setAddress(e.target.value)} required />
            </div>
            <div className="field">
              <label className="label">Category</label>
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Ayurveda</option>
                <option>Yoga</option>
                <option>Siddha</option>
                <option>Unani</option>
                <option>Homeopathy</option>
              </select>
            </div>
            <div className="row">
              <div className="field">
                <label className="label">City</label>
                <input className="input" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="field">
                <label className="label">State</label>
                <input className="input" placeholder="State" value={stateI} onChange={(e) => setStateI(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="form-group">
            <div className="section-title">Location</div>
            <LocationPicker
              value={{ lat, lng }}
              onChange={({ lat: la, lng: ln }) => { setLat(la); setLng(ln); }}
              showMapPreview={showMap}
              onRequestHideMap={() => setShowMap(false)}
              onClear={() => {
                try { localStorage.removeItem('center_latlng'); } catch {}
              }}
            />
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary btn-pill"
                onClick={() => setShowMap(true)}
                disabled={
                  !lat || !lng ||
                  Number.isNaN(parseFloat(lat)) ||
                  Number.isNaN(parseFloat(lng))
                }
                title="Provide valid latitude and longitude to preview on map"
              >
                Show on map
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setLat('');
                  setLng('');
                  setShowMap(false);
                  try { localStorage.removeItem('center_latlng'); } catch {}
                }}
                title="Clear both inputs and hide map"
              >
                Reset location
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-pill">
            {loading ? 'Submitting…' : 'Register Center'}
          </button>
          {error && <div className="helper" style={{ color: 'crimson' }}>{error}</div>}
        </form>
      </div>
    </div>
  );
}
