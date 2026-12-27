import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendOtp, verifyOtp } from '../services/auth';
import { apiFetch } from '../services/api';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER_GYM'>('LOGIN');
  const [phone, setPhone] = useState('+919876543210');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [gymName, setGymName] = useState('');
  const [branchLocation, setBranchLocation] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await sendOtp(phone);
      if (res.mock_otp_hint) setHint(`Mock OTP: ${res.mock_otp_hint}`);
      setStep('OTP');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await verifyOtp(phone, otp);
      if (user.role === 'MEMBER') {
        navigate('/member/home');
      } else {
        navigate('/owner/dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRegisterGym = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: any }>('/auth/register-gym', {
        method: 'POST',
        body: JSON.stringify({
          gym_name: gymName,
          branch_location: branchLocation,
          phone_e164: phone.replace(/[\s-]/g, ''),
        }),
      });
      localStorage.setItem('ib_token', res.token);
      localStorage.setItem('ib_user', JSON.stringify(res.user));
      navigate('/owner/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background:
          'radial-gradient(circle at 30% 20%, rgba(163, 230, 53, 0.08), transparent 45%), radial-gradient(circle at 80% 80%, rgba(255, 85, 0, 0.08), transparent 45%), #090a0c',
      }}
    >
      <div className="glass-card" style={{ maxWidth: '420px', width: '100%', display: 'grid', gap: '16px' }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ color: 'var(--accent)', fontSize: '2rem' }}>IRON BEAST SAAS</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Gym Owner, Staff &amp; Member Portal
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn ${mode === 'LOGIN' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => { setMode('LOGIN'); setError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === 'REGISTER_GYM' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => { setMode('REGISTER_GYM'); setError(''); setPhone('+91'); }}
          >
            Register New Gym
          </button>
        </div>
        {error && <div style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</div>}
        {hint && <div style={{ color: 'var(--success)', fontSize: '0.85rem' }}>{hint}</div>}
        {mode === 'REGISTER_GYM' ? (
          <form onSubmit={handleRegisterGym} style={{ display: 'grid', gap: '12px' }}>
            <input className="input" placeholder="Gym Name (e.g. Titan Fitness)" value={gymName} onChange={(e) => setGymName(e.target.value)} required />
            <input className="input" placeholder="City / Location" value={branchLocation} onChange={(e) => setBranchLocation(e.target.value)} />
            <input className="input" placeholder="Owner Phone (+91...)" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <button className="btn btn-primary" type="submit">Create Gym &amp; Open Dashboard</button>
          </form>
        ) : step === 'PHONE' ? (
          <form onSubmit={handleSendOtp} style={{ display: 'grid', gap: '12px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Phone Number (E.164)</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <button className="btn btn-primary" type="submit">Send OTP</button>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1, fontSize: '0.75rem' }} onClick={() => setPhone('+919000000001')}>
                Demo Owner
              </button>
              <button type="button" className="btn btn-secondary" style={{ flex: 1, fontSize: '0.75rem' }} onClick={() => setPhone('+919000000002')}>
                Demo Staff
              </button>
              <button type="button" className="btn btn-secondary" style={{ flex: 1, fontSize: '0.75rem' }} onClick={() => setPhone('+919876543210')}>
                Demo Member
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerify} style={{ display: 'grid', gap: '12px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Enter 6-digit OTP</label>
            <input className="input" value={otp} onChange={(e) => setOtp(e.target.value)} required placeholder="123456" />
            <button className="btn btn-primary" type="submit">Verify &amp; Login</button>
            <button type="button" className="btn btn-secondary" onClick={() => setStep('PHONE')}>
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
