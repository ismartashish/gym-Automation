import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { getStoredUser } from '../../services/auth';
import { StatusBadge } from '../../components/StatusBadge';

export const MemberMembership: React.FC = () => {
  const user = getStoredUser();
  const [member, setMember] = useState<any>(null);

  useEffect(() => {
    if (user?.member_id) {
      apiFetch<{ member: any }>(`/members/${user.member_id}`).then((r) => setMember(r.member)).catch(console.error);
    }
  }, [user?.member_id]);

  if (!member) return <div className="mobile-content">Loading membership...</div>;

  return (
    <div className="mobile-content">
      <div className="card" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>My Membership</h3>
          <StatusBadge status={member.member_status} />
        </div>
        <div>Plan: <strong>{member.plan_id}</strong></div>
        <div>Start Date: {member.membership_start}</div>
        <div>Expiry Date: {member.membership_end}</div>
      </div>
    </div>
  );
};
