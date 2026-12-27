import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { attendanceApi } from '../../services/attendance';

export const SelfieVerification: React.FC<{ onSuccess: (res: any) => void }> = ({ onSuccess }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreaming(true);
      }
    } catch {
      setError('Camera permission denied. Please allow front camera access.');
    }
  };

  const captureAndVerify = async () => {
    if (!videoRef.current) return;
    setLoading(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.8);

      const stream = videoRef.current.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());

      const res = await attendanceApi.verifySelfie(base64);
      onSuccess(res);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ display: 'grid', gap: '12px' }}>
      <h3>Step 3: Verify Your Identity</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        Capture a live selfie using your front camera.
      </p>
      {error && <div style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</div>}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: '100%', borderRadius: '8px', background: '#000', display: streaming ? 'block' : 'none' }}
      />
      {!streaming ? (
        <button className="btn btn-primary" onClick={startCamera}>
          <Camera size={18} />
          Open Front Camera
        </button>
      ) : (
        <button className="btn btn-primary" onClick={captureAndVerify} disabled={loading}>
          {loading ? 'Verifying Liveness...' : 'Capture & Verify Selfie'}
        </button>
      )}
    </div>
  );
};
