import { useCallback, useState } from 'react';

export default function useGeolocation(options) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const supported = typeof navigator !== 'undefined' && !!navigator.geolocation;

  const ipFallback = useCallback(async () => {
    try {
      setLocating(true);
      setError('');
      // Use a public IP geolocation service with CORS support
      const resp = await fetch('https://ipapi.co/json/');
      if (!resp.ok) throw new Error('IP service error');
      const data = await resp.json();
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        setCoords({ lat: Number(data.latitude.toFixed(4)), lng: Number(data.longitude.toFixed(4)) });
        setAccuracy(25000); // ~25km rough estimate for IP geolocation
      } else {
        throw new Error('IP geolocation unavailable');
      }
    } catch (e) {
      setError('IP-based location failed');
    } finally {
      setLocating(false);
    }
  }, []);

  const request = useCallback(() => {
    if (!supported) {
      setError('Geolocation not supported');
      return;
    }
    setLocating(true);
    setError('');
    const merged = {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 600000,
      ...(options || {}),
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        if (typeof pos.coords.accuracy === 'number') setAccuracy(Math.round(pos.coords.accuracy));
        setLocating(false);
      },
      (err) => {
        let msg = 'Location error';
        if (err) {
          if (err.code === 1) {
            msg = 'Permission denied. Allow location in your browser.';
          } else if (err.code === 2) {
            msg = 'Location unavailable. Check internet and OS location services.';
          } else if (err.code === 3) {
            msg = 'Location request timed out. Try again near a window.';
          } else if (typeof err.message === 'string' && err.message.toLowerCase().includes('secure origin')) {
            msg = 'Use HTTPS or localhost to access location.';
          } else if (typeof err.message === 'string') {
            msg = err.message;
          }
        }
        setError(msg);
        setLocating(false);
      },
      merged
    );
  }, [options, supported]);

  const requestHighAccuracy = useCallback(() => {
    if (!supported) {
      setError('Geolocation not supported');
      return;
    }
    setLocating(true);
    setError('');
    const merged = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 0,
      ...(options || {}),
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(7));
        const lng = Number(pos.coords.longitude.toFixed(7));
        setCoords({ lat, lng });
        if (typeof pos.coords.accuracy === 'number') setAccuracy(Math.round(pos.coords.accuracy));
        setLocating(false);
      },
      (err) => {
        let msg = 'Location error';
        if (err) {
          if (err.code === 1) {
            msg = 'Permission denied. Allow location in your browser.';
          } else if (err.code === 2) {
            msg = 'Location unavailable. Check internet and OS location services.';
          } else if (err.code === 3) {
            msg = 'High-accuracy request timed out. Try again outdoors.';
          } else if (typeof err.message === 'string') {
            msg = err.message;
          }
        }
        setError(msg);
        setLocating(false);
      },
      merged
    );
  }, [options, supported]);

  const requestIpApprox = useCallback(() => {
    ipFallback();
  }, [ipFallback]);

  return { coords, error, locating, accuracy, supported, request, requestHighAccuracy, requestIpApprox, setCoords };
}
