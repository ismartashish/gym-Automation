import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { attendanceApi } from '../../services/attendance';

export const LocationVerification: React.FC<{
  onSuccess: (data: { distance_m: number; accuracy_m: number }) => void;
}> = ({ onSuccess }) => {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestLocation = () => {
    setError('');
    setLoading(true);
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await attendanceApi.verifyLocation(
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.accuracy
          );
          onSuccess({ distance_m: res.distance_m, accuracy_m: res.accuracy_m });
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setError(`Location permission denied or unavailable (${err.message}). Please enable GPS and retry.`);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="card" style={{ display: 'grid', gap: '12px' }}>
      <h3>Step 2: Verify Gym Location</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        Confirm you are physically at IRON BEAST Fitness &amp; Gym (within 100m).
      </p>
      {error && <div style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</div>}
      <button className="btn btn-primary" onClick={requestLocation} disabled={loading}>
        <MapPin size={18} />
        {loading ? 'Checking GPS...' : 'Verify My Location'}
      </button>
    </div>
  );
};
