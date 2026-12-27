import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { attendanceApi } from '../../services/attendance';

export const QRDisplay: React.FC = () => {
  const [session, setSession] = useState<{ token: string; expires_at: string; ttl_seconds: number } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(45);

  const fetchQr = async () => {
    try {
      const res = await attendanceApi.getCurrentQr();
      setSession(res.session);
      const diff = Math.max(0, Math.floor((new Date(res.session.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchQr();
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchQr();
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '24px' }}>
      <div
        className="card"
        style={{
          maxWidth: '420px',
          width: '100%',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <h2 style={{ color: 'var(--accent)', fontSize: '1.8rem' }}>IRON BEAST</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Scan to Check In</p>
        <div style={{ background: '#ffffff', padding: '16px', borderRadius: '8px' }}>
          {session ? <QRCodeSVG value={session.token} size={240} /> : <div>Generating QR...</div>}
        </div>
        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
          Refreshes in <span style={{ color: 'var(--accent)' }}>{secondsLeft}s</span>
        </div>
        <button className="btn btn-secondary" onClick={() => attendanceApi.rotateQr().then((r) => setSession(r.session))}>
          Rotate QR Now
        </button>
      </div>
    </div>
  );
};
