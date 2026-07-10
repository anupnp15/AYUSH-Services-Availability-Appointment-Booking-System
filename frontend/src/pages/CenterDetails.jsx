import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import Map from '../components/Map.jsx';

export default function CenterDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [openAvail, setOpenAvail] = useState({});

  useEffect(() => {
    async function run() {
      setLoading(true);
      const resp = await api.get(`/api/centers/${id}`);
      setData(resp.data);
      setLoading(false);
    }
    run();
  }, [id]);

  if (loading) return <p>Loading…</p>;
  if (!data) return null;
  const { center, doctors } = data;
  function format12(v) {
    if (!v) return '';
    const m = String(v).match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?-(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i);
    if (!m) return v;
    function part(hs, ms, ap) {
      let h = parseInt(hs, 10);
      const min = ms;
      let mer = ap ? ap.toUpperCase() : '';
      if (!mer) {
        mer = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
      } else {
        mer = mer.toUpperCase();
      }
      const hh = String(h === 0 ? 12 : h).padStart(2, '0');
      return `${hh}:${min} ${mer}`;
    }
    const a = part(m[1], m[2], m[3]);
    const b = part(m[4], m[5], m[6]);
    return `${a} - ${b}`;
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 16 }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="panel" style={{ borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0 }}>{center.centerName}</h2>
                <div style={{ color: '#6b7280', marginTop: 2 }}>{center.address}</div>
              </div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{center.location?.city} {center.location?.state}</div>
            </div>
            {!!center.category && (
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <span className="chip" style={{ fontSize: 12, padding: '4px 8px' }}>
                  {center.category}
                </span>
              </div>
            )}
          </div>

            <div>
              <h3 style={{ marginTop: 0 }}>Doctors</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              {doctors.map(d => (
                <div key={d._id} className="panel" style={{ padding: 14, borderRadius: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 10, background: 'linear-gradient(135deg,#f5f5f5,#e5e7eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151', fontWeight: 700, fontSize: 13, textTransform: 'uppercase' }}>
                        {(d.name || 'D').charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, lineHeight: 1 }}>{d.name}</div>
                        <div style={{ color: '#6b7280', fontSize: 12 }}>{d.specialization}</div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: d.onLeave ? '#fee2e2' : '#dcfce7',
                        color: d.onLeave ? '#b91c1c' : '#166534',
                        border: '1px solid #e5e7eb',
                      }}
                    >
                      {d.onLeave ? 'On leave' : 'Active'}
                    </span>
                  </div>
                  {Array.isArray(d.availability) && d.availability.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        aria-expanded={(openAvail[d._id] ?? false)}
                        onClick={() =>
                          setOpenAvail((prev) => ({ ...prev, [d._id]: !(prev[d._id] ?? false) }))
                        }
                        className="panel-row"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '6px 10px', borderRadius: 8, cursor: 'pointer', marginBottom: 6 }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ fontSize: 13, color: '#6b7280' }}>Availability</div>
                          <span className="chip" style={{ fontSize: 11, padding: '2px 8px', color: '#4338ca' }}>
                            {((d.availability || []).reduce((n, a) => n + ((a.slots || []).length), 0))} slots
                          </span>
                        </div>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          style={{
                            transform: (openAvail[d._id] ?? false) ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform .15s ease',
                          }}
                        >
                          <path d="M6 9l6 6 6-6" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      {(openAvail[d._id] ?? false) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {d.availability.flatMap((a) => {
                            const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
                            const day = names[a.weekday] ?? `W${a.weekday}`;
                            return (a.slots || []).map((s, idx) => (
                              <span key={`${a.weekday}-${idx}-${s}`} className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '4px 10px' }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                  <path d="M12 7v5l4 2" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" stroke="#6b7280" strokeWidth="2" fill="none"/>
                                </svg>
                                <span>{day} • {format12(s)}</span>
                              </span>
                            ));
                          })}
                        </div>
                      )}
                    </div>
                  )}
                  <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                    {d.onLeave ? (
                      <span style={{ color: '#6b7280' }}>Booking unavailable while on leave</span>
                    ) : (
                      <Link to={`/book/${center._id}?doctorId=${d._id}`} className="btn btn-primary" style={{ padding: '6px 10px' }}>
                        Book with {d.name}
                      </Link>
                    )}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(center.centerName + ' ' + (center.address || ''))}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px' }}
                    >
                      View on Maps
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <div className="map-card">
            <div className="helper" style={{ marginBottom: 6 }}>Location</div>
            <Map
              points={center.geo && center.geo.coordinates ? [center] : []}
              active={center}
              forceIframe
            />
          </div>
        </div>
      </div>
    </div>
  );
}
