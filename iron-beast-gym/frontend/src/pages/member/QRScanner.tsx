import React, { useState } from 'react';
import { attendanceApi } from '../../services/attendance';

export const QRScanner: React.FC<{ onSuccess: (qrSessionId: string) => void }> = ({ onSuccess }) => {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await attendanceApi.verifyQr(token.trim());
      onSuccess(res.qr_session_id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ display: 'grid', gap: '12px' }}>
      <h3>Step 1: Scan Entrance QR</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        Point your camera at the rotating QR code at the IRON BEAST entrance, or paste the active QR token below.
      </p>
      {error && <div style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</div>}
      <form onSubmit={handleVerify} style={{ display: 'grid', gap: '10px' }}>
        <input
          className="input"
          placeholder="Paste QR token..."
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Verifying QR...' : 'Verify QR & Continue'}
        </button>
      </form>
    </div>
  );
};
