import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, CreditCard, Calendar, Tag } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { getStoredUser } from '../../services/auth';
import { StatusBadge } from '../../components/StatusBadge';

export const MemberHome: React.FC = () => {
  const user = getStoredUser();
  const [member, setMember] = useState<any>(null);

  useEffect(() => {
    if (user?.member_id) {
      apiFetch<{ member: any }>(`/members/${user.member_id}`).then((r) => setMember(r.member)).catch(console.error);
    }
  }, [user?.member_id]);

  return (
    <div className="mobile-content">
      <div className="member-bento">
        <div className="glass-card hero-banner" style={{ minHeight: '220px' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600, letterSpacing: '0.08em' }}>
              MEMBER PORTAL
            </span>
            <h2 style={{ fontSize: '2rem', marginTop: '4px' }}>Welcome to IRON BEAST</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
              {member ? `${member.full_name} • ${member.member_code}` : 'Ready to crush your workout today'}
            </p>
          </div>
          <Link to="/member/check-in" className="btn btn-primary" style={{ padding: '14px 20px', fontSize: '1rem', borderRadius: '12px', alignSelf: 'flex-start' }}>
            <QrCode size={20} />
            SCAN QR TO CHECK IN
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {member && (
            <div className="glass-card" style={{ display: 'grid', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Membership Status</strong>
                <StatusBadge status={member.member_status} />
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Plan: <strong style={{ color: 'var(--text-primary)' }}>{member.plan_id}</strong>
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Expires: <strong style={{ color: 'var(--text-primary)' }}>{member.membership_end}</strong>
              </div>
            </div>
          )}

          <div className="glass-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <Link to="/member/payments" className="btn btn-secondary" style={{ borderRadius: '12px' }}>
              <CreditCard size={16} /> Payments
            </Link>
            <Link to="/member/attendance" className="btn btn-secondary" style={{ borderRadius: '12px' }}>
              <Calendar size={16} /> History
            </Link>
            <Link to="/member/offers" className="btn btn-secondary" style={{ borderRadius: '12px', gridColumn: 'span 2' }}>
              <Tag size={16} /> View Active Offers
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
