import { useEffect, useState } from 'react';
import useGeolocation from '../hooks/useGeolocation.js';
import Map from './Map.jsx';

export default function LocationPicker({
  value,
  onChange,
  showMapPreview = false,
  buttonLabel = 'Use my location',
  allowManual = true,
  onRequestHideMap,
  onClear,
}) {
  const { coords, request, requestHighAccuracy, locating, accuracy, error, supported } = useGeolocation();

  useEffect(() => {
    if (coords && onChange) {
      onChange({ lat: coords.lat.toString(), lng: coords.lng.toString() });
    }
  }, [coords, onChange]);

  const lat = value?.lat || '';
  const lng = value?.lng || '';

  const updateLat = (e) => { onChange && onChange({ lat: e.target.value, lng }); };
  const updateLng = (e) => { onChange && onChange({ lat, lng: e.target.value }); };

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const canPreview =
    showMapPreview &&
    lat !== '' &&
    lng !== '' &&
    !Number.isNaN(latNum) &&
    !Number.isNaN(lngNum);

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {allowManual && (
        <div className="row">
          <div className="field">
            <label className="label">Latitude</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                placeholder="Latitude"
                value={lat}
                onChange={updateLat}
                onFocus={(e) => e.target.select()}
                readOnly={false}
                style={{ paddingRight: 34, pointerEvents: 'auto', userSelect: 'text' }}
              />
              <button
                type="button"
                onClick={() => onChange && onChange({ lat: '', lng })}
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
                  display: lat ? 'inline-flex' : 'none'
                }}
              >
                ×
              </button>
            </div>
          </div>
          <div className="field">
            <label className="label">Longitude</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                placeholder="Longitude"
                value={lng}
                onChange={updateLng}
                onFocus={(e) => e.target.select()}
                readOnly={false}
                style={{ paddingRight: 34, pointerEvents: 'auto', userSelect: 'text' }}
              />
              <button
                type="button"
                onClick={() => onChange && onChange({ lat, lng: '' })}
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
                  display: lng ? 'inline-flex' : 'none'
                }}
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => { request(); }}
          disabled={!supported || locating}
        >
          {locating ? 'Getting location…' : buttonLabel}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => { requestHighAccuracy(); }}
          disabled={!supported || locating}
          title="Uses GPS/high-accuracy sensors; may take longer"
        >
          {locating ? 'Improving…' : 'High accuracy'}
        </button>
        {typeof accuracy === 'number' && (
          <span className="helper">±{accuracy} m</span>
        )}
      </div>
      {error && <div className="helper" style={{ color: 'crimson' }}>{error}</div>}
      {canPreview && (
        <div className="map-card">
          <div className="helper" style={{ marginBottom: 6 }}>Location preview</div>
          <Map
            active={{ geo: { type: 'Point', coordinates: [lngNum, latNum] } }}
            forceIframe
          />
        </div>
      )}
    </div>
  );
}
