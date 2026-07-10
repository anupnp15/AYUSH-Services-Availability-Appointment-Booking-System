import { useEffect, useMemo, useRef, useState } from 'react';

export default function Map({
  points = [],
  active,
  showDirections = false,
  currentLocation = null,
  forceIframe = false,
}) {
  const ref = useRef(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const [themeMode, setThemeMode] = useState(() => document.documentElement.getAttribute('data-theme') || 'light');

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setThemeMode(document.documentElement.getAttribute('data-theme') || 'light');
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const target = useMemo(() => {
    if (active && active.geo?.coordinates) {
      return {
        lat: active.geo.coordinates[1],
        lng: active.geo.coordinates[0],
        name: active.centerName || 'Selected',
        location: active.location || {},
      };
    }
    if (points.length && points[0]?.geo?.coordinates) {
      return {
        lat: points[0].geo.coordinates[1],
        lng: points[0].geo.coordinates[0],
        name: points[0].centerName || 'Selected',
        location: points[0].location || {},
      };
    }
    return { lat: 20.5937, lng: 78.9629, name: 'India', location: {} };
  }, [active, points]);

  function getMapSrc() {
    if (!target) return '';
    // Fallback to address search if active exists but lacks geo coordinates
    if (active && (!active.geo || !active.geo.coordinates)) {
      const parts = [
        active.centerName,
        active.address,
        active.location?.city,
        active.location?.state,
        active.location?.pincode,
      ].filter(Boolean).join(', ');
      const q = encodeURIComponent(parts || active.centerName || 'India');
      return `https://maps.google.com/maps?q=${q}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    }
    if (showDirections) {
      const destination = `daddr=${target.lat},${target.lng}`;
      if (currentLocation && typeof currentLocation.lat === 'number' && typeof currentLocation.lng === 'number') {
        const origin = `saddr=${currentLocation.lat},${currentLocation.lng}`;
        return `https://maps.google.com/maps?${origin}&${destination}&output=embed`;
      }
      return `https://maps.google.com/maps?saddr=Current+Location&${destination}&output=embed`;
    }
    return `https://maps.google.com/maps?q=${target.lat},${target.lng}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }

  useEffect(() => {
    if (!apiKey) return;
    if (showDirections) return; // use iframe for directions mode to keep it simple without JS Directions API
    const darkStyles = [
      { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
      { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
      { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#4b6878' }] },
      { featureType: 'administrative.land_parcel', elementType: 'labels.text.fill', stylers: [{ color: '#64779e' }] },
      { featureType: 'administrative.province', elementType: 'geometry.stroke', stylers: [{ color: '#4b6878' }] },
      { featureType: 'landscape.man_made', elementType: 'geometry.stroke', stylers: [{ color: '#334e87' }] },
      { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#023e58' }] },
      { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#283d6a' }] },
      { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#6f9ba5' }] },
      { featureType: 'poi', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
      { featureType: 'poi.park', elementType: 'geometry.fill', stylers: [{ color: '#023e58' }] },
      { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#3C7680' }] },
      { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
      { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#98a5be' }] },
      { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
      { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2c6675' }] },
      { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#255763' }] },
      { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#b0d5ce' }] },
      { featureType: 'transit', elementType: 'labels.text.fill', stylers: [{ color: '#98a5be' }] },
      { featureType: 'transit', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
      { featureType: 'transit.line', elementType: 'geometry.fill', stylers: [{ color: '#283d6a' }] },
      { featureType: 'transit.station', elementType: 'geometry', stylers: [{ color: '#3a4762' }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
      { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4e6d70' }] }
    ];
    let script = document.querySelector('script[data-gmaps]');
    if (!script) {
      script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
      script.async = true;
      script.defer = true;
      script.setAttribute('data-gmaps', '1');
      document.head.appendChild(script);
    }
    const init = () => {
      const defaultCenter = { lat: target.lat, lng: target.lng };
      const map = new window.google.maps.Map(ref.current, {
        center: defaultCenter,
        zoom: 6,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: true,
        gestureHandling: 'greedy',
        styles: themeMode === 'dark' ? darkStyles : undefined,
      });
      const bounds = new window.google.maps.LatLngBounds();
      let hasAny = false;
      let activePos = null;
      points.forEach((p) => {
        if (!p.geo || !p.geo.coordinates) return;
        const pos = { lat: p.geo.coordinates[1], lng: p.geo.coordinates[0] };
        bounds.extend(pos);
        hasAny = true;
        const marker = new window.google.maps.Marker({ position: pos, map, title: p.centerName });
        const info = new window.google.maps.InfoWindow({
          content: `<div><strong>${p.centerName}</strong><br/>${p.location?.city || ''}</div>`,
        });
        marker.addListener('click', () => info.open({ anchor: marker, map }));
        if (active && active.geo && active.geo.coordinates && active.geo.coordinates[0] === p.geo.coordinates[0] && active.geo.coordinates[1] === p.geo.coordinates[1]) {
          activePos = pos;
          info.open({ anchor: marker, map });
        }
      });
      if (hasAny && !activePos) {
        map.fitBounds(bounds);
      }
      if (activePos) {
        map.setCenter(activePos);
        map.setZoom(14);
      }
    };
    const onLoad = () => {
      if (window.google && window.google.maps) init();
    };
    script && script.addEventListener('load', onLoad);
    return () => {
      script && script.removeEventListener('load', onLoad);
    };
  }, [apiKey, points, showDirections, target.lat, target.lng, themeMode]);

  // If no API key, or directions mode, or forced, or active has no geo (address-only), render iframe
  if (!apiKey || showDirections || forceIframe || (active && (!active.geo || !active.geo.coordinates))) {
    const src = getMapSrc();
    return (
      <iframe
        title="Google Map"
        src={src}
        className="map-embed"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }

  return <div ref={ref} className="map-canvas" />;
}
