import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { QRScanner } from './QRScanner';
import { LocationVerification } from './LocationVerification';
import { SelfieVerification } from './SelfieVerification';
import { attendanceApi } from '../../services/attendance';

export const CheckIn: React.FC = () => {
  const [step, setStep] = useState<'QR' | 'GPS' | 'SELFIE' | 'DONE'>('QR');
  const [qrSessionId, setQrSessionId] = useState('');
  const [gpsData, setGpsData] = useState<{ distance_m: number; accuracy_m: number } | null>(null);
  const [doneMsg, setDoneMsg] = useState('');
  const [error, setError] = useState('');

  const handleSelfieSuccess = async (selfieRes: any) => {
    setError('');
    try {
      const final = await attendanceApi.finalize({
        qr_session_id: qrSessionId,
        gps_verified: true,
        gps_distance_m: gpsData?.distance_m || 0,
        gps_accuracy_m: gpsData?.accuracy_m || 0,
        ...selfieRes,
      });
      setDoneMsg(final.message);
      setStep('DONE');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="mobile-content">
      {error && <div className="card" style={{ borderColor: 'var(--error)', color: 'var(--error)' }}>{error}</div>}
      {step === 'QR' && (
        <QRScanner
          onSuccess={(id) => {
            setQrSessionId(id);
            setStep('GPS');
          }}
        />
      )}
      {step === 'GPS' && (
        <LocationVerification
          onSuccess={(data) => {
            setGpsData(data);
            setStep('SELFIE');
          }}
        />
      )}
      {step === 'SELFIE' && <SelfieVerification onSuccess={handleSelfieSuccess} />}
      {step === 'DONE' && (
        <div className="card" style={{ textAlign: 'center', padding: '32px', display: 'grid', gap: '12px', justifyItems: 'center' }}>
          <CheckCircle2 size={48} color="var(--success)" />
          <h3>Attendance Successful!</h3>
          <p style={{ color: 'var(--text-secondary)' }}>{doneMsg}</p>
        </div>
      )}
    </div>
  );
};
