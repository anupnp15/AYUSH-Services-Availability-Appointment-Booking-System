import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api';
import Map from '../components/Map.jsx';

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [nearMe, setNearMe] = useState(false);
  const [coords, setCoords] = useState({ lat: '', lng: '' });
  const [today, setToday] = useState(false);
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(null);
  const [allCenters, setAllCenters] = useState([]);
  const [navigateMode, setNavigateMode] = useState(false);
  const [locating, setLocating] = useState(false);
  const scrollToMap = () => {
    const el = document.getElementById('home-map');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const role = localStorage.getItem('role');
    if (role === 'center') {
      nav('/dashboard/center');
    } else if (role === 'admin') {
      nav('/dashboard/admin');
    }
  }, [nav]);

  const onSubmit = (e) => {
    e.preventDefault();
    // Stay on this page and filter the left list/map
    if (nearMe && coords.lat && coords.lng) {
      // trigger effect by updating coords shallowly
      setCoords({ ...coords });
    } else {
      const list = allCenters || [];
      const filtered = category ? list.filter(c => c.category === category) : list;
      setPreview(filtered);
      setActive(filtered && filtered.length ? filtered[0] : null);
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => { setLocating(false); }
    );
  };
  const getLocationHighAccuracy = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => { setLocating(false); },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    async function run() {
      setLoading(true);
      try {
        if (nearMe && coords.lat && coords.lng) {
          const params = new URLSearchParams();
          params.set('lat', coords.lat);
          params.set('lng', coords.lng);
          params.set('radiusKm', '10');
          if (category) params.set('category', category);
          if (today) params.set('today', 'true');
          const resp = await api.get(`/api/centers/search?${params.toString()}`);
          setPreview(resp.data || []);
          if (resp.data && resp.data.length) setActive(resp.data[0]);
        } else {
          // load all registered centers when Near me is off
          const respAll = await api.get('/api/centers');
          const list = respAll.data || [];
          const filtered = category ? list.filter(c => c.category === category) : list;
          setAllCenters(list);
          setPreview(filtered);
          if (filtered && filtered.length) setActive(filtered[0]);
        }
      } finally {
        setLoading(false);
      }
    }
    run();
  }, [nearMe, coords.lat, coords.lng, category, today]);

  return (
    <div>
      <section className="hero">
        <div className="hero-grid">
          <div className="hero-main">
            <h1 className="hero-title">Find AYUSH wellness and care near you</h1>
            <p className="hero-sub">Search Ayurveda, Yoga, Siddha, Unani, and Homeopathy centers</p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-pill"
                onClick={() => { setNearMe(true); getLocation(); scrollToMap(); }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" fill="#fff"/>
                </svg>
                Search near me
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => { setNearMe(false); scrollToMap(); }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2C8.686 2 6 4.686 6 8c0 4.5 6 12 6 12s6-7.5 6-12c0-3.314-2.686-6-6-6zm0 8.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill="#fff" opacity=".9"/>
                </svg>
                Browse all centers
              </button>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-illustration">
              <img
                src={`${import.meta.env.BASE_URL}images/ayush-hero-cards.png.png`}
                alt="Ayurveda, Yoga, Siddha, Unani and Homeopathy cards"
                width="380"
                height="285"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="hero-img"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="search-card">
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
          {/* removed input/select row */}
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="label" style={{ margin: 0 }}>Category</div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setCategory('')}
                style={{ padding: '4px 10px' }}
              >
                Clear
              </button>
            </div>
            <div className="chips panel">
              {['All','Ayurveda','Yoga','Siddha','Unani','Homeopathy'].map((c) => {
                const value = c === 'All' ? '' : c;
                const active = category === value;
                return (
                  <button
                    key={c}
                    type="button"
                    className="chip"
                    aria-pressed={active}
                    onClick={() => setCategory(value)}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="panel-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => { setNearMe(true); getLocation(); }}
              disabled={locating}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" fill="#fff"/>
              </svg>
              {locating ? 'Locating…' : 'Use my location'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setNearMe(true); getLocationHighAccuracy(); }}
              title="Uses GPS/high-accuracy sensors; may take longer"
              disabled={locating}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 4a8 8 0 1 1-8 8h2a6 6 0 1 0 6-6V4z" fill="#374151"/>
              </svg>
              High accuracy
            </button>
            {locating && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e5e7eb', color: '#6b7280' }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: 'var(--brand)' }} />
                Getting your location…
              </div>
            )}
            {active && coords.lat && coords.lng && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setNavigateMode(true)}
                title="Show directions from your location"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2l9 20-9-4-9 4 9-20z" fill="#374151"/>
                </svg>
                Navigate
              </button>
            )}
            {nearMe && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={getLocation}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2v2a8 8 0 1 1-7.446 4.98l1.84-.784A6 6 0 1 0 12 6V4l4 3-4 3V8a4 4 0 1 0 3.465 1.997l1.732-1A6 6 0 1 1 12 6V4z" fill="#374151"/>
                </svg>
                Refresh location
              </button>
            )}
          </div>
        </form>
      </div>
          <div className="panel" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div className="label" style={{ margin: 0 }}>Coordinates</div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => { setCoords({ lat: '', lng: '' }); setNavigateMode(false); }}
            style={{ padding: '4px 10px' }}
          >
            Clear
          </button>
        </div>
        <div className="row">
          <div className="field" style={{ flex: 1 }}>
            <label className="label">Latitude</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                placeholder="Latitude"
                value={coords.lat}
                onChange={(e) => setCoords({ ...coords, lat: e.target.value })}
                style={{ paddingRight: 34 }}
              />
              <button
                type="button"
                onClick={() => setCoords({ ...coords, lat: '' })}
                aria-label="Clear latitude"
                title="Clear"
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  padding: 4,
                  cursor: 'pointer',
                  color: '#6b7280',
                  display: coords.lat ? 'inline-flex' : 'none'
                }}
              >
                ×
              </button>
            </div>
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label className="label">Longitude</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                placeholder="Longitude"
                value={coords.lng}
                onChange={(e) => setCoords({ ...coords, lng: e.target.value })}
                style={{ paddingRight: 34 }}
              />
              <button
                type="button"
                onClick={() => setCoords({ ...coords, lng: '' })}
                aria-label="Clear longitude"
                title="Clear"
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  padding: 4,
                  cursor: 'pointer',
                  color: '#6b7280',
                  display: coords.lng ? 'inline-flex' : 'none'
                }}
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="map-card" id="home-map">
        <div className="helper" style={{ marginBottom: 8 }}>
          {nearMe
            ? (loading ? 'Finding nearby centers…' : `${preview.length} centers near you`)
            : (loading ? 'Loading all centers…' : `${preview.length} registered centers`)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 12 }}>
          <div className="mini-pane">
            <div className="mini-list">
              {preview.map((c) => (
                <div
                  key={c._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActive(c)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(c); } }}
                  className={`mini-item ${active && active._id === c._id ? 'active' : ''}`}
                >
                  <div className="mini-left">
                    <div className="mini-avatar">{(c.centerName || ' ')[0]?.toUpperCase()}</div>
                    <div className="mini-text">
                      <div className="mini-title">
                        <span className="mini-name">{c.centerName}</span>
                        {c.category && <span className="badge">{c.category}</span>}
                      </div>
                      <div className="mini-sub helper">{c.location?.city}, {c.location?.state} {c.location?.pincode}</div>
                    </div>
                  </div>
                  <div className="mini-actions">
                      <button
                        type="button"
                        aria-label="Show on map"
                        onClick={(e) => { e.stopPropagation(); setActive(c); }}
                        className="icon-btn"
                        title="Show on map"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M12 2C8.686 2 6 4.686 6 8c0 4.5 6 12 6 12s6-7.5 6-12c0-3.314-2.686-6-6-6zm0 8.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill="#374151"/>
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label="Book a doctor"
                        onClick={(e) => {
                          e.stopPropagation();
                          const token = localStorage.getItem('token');
                          if (!token) {
                            nav('/login');
                          } else {
                            nav(`/centers/${c._id}`);
                          }
                        }}
                        className="icon-btn"
                        title="Book"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M7 2h10a2 2 0 0 1 2 2v16l-7-3-7 3V4a2 2 0 0 1 2-2z" fill="var(--brand)"/>
                        </svg>
                      </button>
                  </div>
                </div>
              ))}
              {preview.length === 0 && <div className="helper">No centers to show</div>}
            </div>
          </div>
          <div>
            <Map
              points={preview}
              active={active}
              forceIframe
              showDirections={navigateMode}
              currentLocation={{
                lat: Number(coords.lat),
                lng: Number(coords.lng),
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
