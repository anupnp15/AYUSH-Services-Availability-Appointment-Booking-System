import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api';
import Map from '../components/Map.jsx';

export default function SearchResults() {
  const { search } = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const params = new URLSearchParams(search);
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));

  function haversine(lat1, lon1, lat2, lon2) {
    const toRad = (x) => (x * Math.PI) / 180;
    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  useEffect(() => {
    async function run() {
      setLoading(true);
      setError('');
      try {
        const resp = await api.get(`/api/centers/search${search}`);
        let list = resp.data || [];
        if (!Number.isNaN(lat) && !Number.isNaN(lng) && params.get('lat') && params.get('lng')) {
          list = list.map((c) => {
            const g = c.geo?.coordinates;
            let distanceKm = null;
            if (g && g.length === 2) {
              distanceKm = haversine(lat, lng, g[1], g[0]);
            }
            return { ...c, _distanceKm: distanceKm };
          }).sort((a, b) => {
            if (a._distanceKm == null) return 1;
            if (b._distanceKm == null) return -1;
            return a._distanceKm - b._distanceKm;
          });
        }
        setItems(list);
      } catch (e) {
        setError('Failed to load results');
      } finally {
        setLoading(false);
      }
    }
    run();
  }, [search]);

  return (
    <div>
      <h2>Search results</h2>
      <Map points={items} />
      {loading && <p>Loading…</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <div style={{ display: 'grid', gap: 12 }}>
        {items.map((c) => (
          <Link
            key={c._id}
            to={`/centers/${c._id}`}
            style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid #e5e7eb' }}
          >
            <strong>{c.centerName}</strong>
            <div>{c.location?.city}, {c.location?.state} {c.location?.pincode}</div>
            <div style={{ color: '#555' }}>{c.category}</div>
            {c._distanceKm != null && <div style={{ color: 'var(--brand)' }}>{c._distanceKm.toFixed(1)} km</div>}
          </Link>
        ))}
        {!loading && items.length === 0 && <p>No centers found.</p>}
      </div>
    </div>
  );
}
