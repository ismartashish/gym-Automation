import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingState } from '../../components/LoadingState';

export const MemberDetails: React.FC = () => {
  const { id } = useParams();
  const [member, setMember] = useState<any>(null);

  useEffect(() => {
    apiFetch<{ member: any }>(`/members/${id}`).then((r) => setMember(r.member)).catch(console.error);
  }, [id]);

  if (!member) return <LoadingState text="Loading member profile..." />;

  return (
    <div className="card" style={{ display: 'grid', gap: '12px', maxWidth: '640px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{member.full_name}</h2>
        <StatusBadge status={member.member_status} />
      </div>
      <div>Code: <strong>{member.member_code}</strong></div>
      <div>Phone: {member.phone_e164}</div>
      <div>Email: {member.email || '—'}</div>
      <div>Plan: {member.plan_id}</div>
      <div>Membership: {member.membership_start} to {member.membership_end}</div>
      <div>WhatsApp Opt-In: {member.whatsapp_opt_in}</div>
      <div>Biometric Consent: {member.biometric_consent}</div>
    </div>
  );
};
