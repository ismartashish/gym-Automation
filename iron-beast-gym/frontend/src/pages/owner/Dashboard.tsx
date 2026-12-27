import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, IndianRupee, CalendarCheck, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { attendanceApi } from '../../services/attendance';
import { LoadingState } from '../../components/LoadingState';

const Sparkline: React.FC<{ color: string }> = ({ color }) => (
  <svg width="100%" height="32" viewBox="0 0 120 32" fill="none">
    <path
      d="M2 26 C 18 24, 24 12, 40 16 C 56 20, 68 6, 84 10 C 98 14, 108 4, 118 8"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [recentAttendance, setRecentAttendance] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/reports/overview').then(setStats).catch(console.error);
    attendanceApi.getHistory().then((r) => setRecentAttendance(r.attendance.slice(0, 4))).catch(console.error);
  }, []);

  if (!stats) return <LoadingState text="Loading IRON BEAST dashboard..." />;

  const fmt = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
  const collectionPct = stats.monthly_revenue_paise + stats.outstanding_dues_paise > 0
    ? Math.round((stats.monthly_revenue_paise / (stats.monthly_revenue_paise + stats.outstanding_dues_paise)) * 100)
    : 68;

  const weekBars = [
    { day: 'Mon', val: 71 },
    { day: 'Tue', val: 38 },
    { day: 'Wed', val: 80 },
    { day: 'Thu', val: 22 },
    { day: 'Fri', val: 54 },
    { day: 'Sat', val: 35 },
    { day: 'Sun', val: 12 },
  ];

  return (
    <div className="bento-grid">
      <div className="bento-left">
        {/* Hero Banner */}
        <div className="glass-card hero-banner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600, letterSpacing: '0.08em' }}>
                LIVE GYM OPERATIONS
              </span>
              <h2 style={{ fontSize: '2.1rem', marginTop: '4px' }}>IRON BEAST FITNESS &amp; GYM</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '460px' }}>
                Automated QR + GPS + Selfie attendance, Razorpay billing, and WhatsApp member retention.
              </p>
            </div>
            <Link
              to="/owner/attendance-qr"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(0,0,0,0.45)',
                border: '1px solid var(--border-subtle)',
                padding: '8px 14px',
                borderRadius: '12px',
                fontSize: '0.82rem',
              }}
            >
              <CheckCircle2 size={16} color="var(--success)" />
              <span>QR Entrance Active</span>
            </Link>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Monthly Collection Progress</span>
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{collectionPct}% Collected</span>
            </div>
            <div className="segmented-bar">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className={`segment ${i < Math.round((collectionPct / 100) * 12) ? (i < 4 ? 'orange' : 'lime') : ''}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Bento Row */}
        <div className="bento-bottom-row">
          {/* Weekly Attendance */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.95rem' }}>Weekly Check-Ins</strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>This Week</span>
            </div>
            <div className="bar-chart">
              {weekBars.map((b) => (
                <div key={b.day} className="bar-col">
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{b.val}</span>
                  <div className="bar-fill" style={{ height: `${b.val}%` }} />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{b.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Collection / Capacity Gauge */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <strong style={{ fontSize: '0.95rem' }}>Revenue Collection</strong>
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <svg width="160" height="90" viewBox="0 0 160 90">
                <path d="M 15 80 A 65 65 0 0 1 145 80" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" strokeLinecap="round" />
                <path
                  d="M 15 80 A 65 65 0 0 1 125 32"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
              </svg>
              <div style={{ marginTop: '-28px', fontSize: '1.6rem', fontWeight: 700 }}>{collectionPct}%</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {fmt(stats.monthly_revenue_paise)} collected
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Dues: {fmt(stats.outstanding_dues_paise)}</span>
              <span>Active: {stats.active_members}</span>
            </div>
          </div>

          {/* Recent Check-Ins */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.95rem' }}>Today&apos;s Check-Ins</strong>
              <Link to="/owner/attendance" style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>See all</Link>
            </div>
            {recentAttendance.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>No check-ins yet today.</div>
            ) : (
              recentAttendance.map((a) => (
                <div
                  key={a.attendance_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.member_id}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      {new Date(a.checkin_at).toLocaleTimeString()} • {a.verification_status}
                    </div>
                  </div>
                  <ChevronRight size={15} color="var(--text-muted)" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right Column: 2x2 KPI Sparklines + Summary */}
      <div className="bento-right">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <Users size={14} /> Active Members
            </div>
            <Sparkline color="#a3e635" />
            <div className="kpi-value">{stats.active_members}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Total: {stats.total_members}</div>
          </div>

          <div className="kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <IndianRupee size={14} /> Monthly Revenue
            </div>
            <Sparkline color="#ff5500" />
            <div className="kpi-value">{fmt(stats.monthly_revenue_paise)}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Captured this month</div>
          </div>

          <div className="kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <CalendarCheck size={14} /> Today&apos;s Entries
            </div>
            <Sparkline color="#22c55e" />
            <div className="kpi-value">{stats.today_attendance}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Verified check-ins</div>
          </div>

          <div className="kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <AlertTriangle size={14} /> Expiring Soon
            </div>
            <Sparkline color="#f59e0b" />
            <div className="kpi-value">{stats.expiring_soon}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Next 7 days</div>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <strong style={{ fontSize: '0.95rem' }}>Quick Actions</strong>
          <Link to="/owner/members" className="btn btn-primary" style={{ borderRadius: '12px' }}>
            Register New Member
          </Link>
          <Link to="/owner/dues" className="btn btn-secondary" style={{ borderRadius: '12px' }}>
            View Monthly Dues
          </Link>
          <Link to="/member/home" className="btn btn-secondary" style={{ borderRadius: '12px' }}>
            Open Member PWA
          </Link>
        </div>
      </div>
    </div>
  );
};
