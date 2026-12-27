import React from 'react';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const upper = (status || '').toUpperCase();
  let cls = 'badge-neutral';
  if (['ACTIVE', 'PAID', 'VERIFIED', 'CAPTURED', 'PASSED', 'MATCHED'].includes(upper)) {
    cls = 'badge-success';
  } else if (['PARTIAL', 'PENDING', 'PENDING_REVIEW', 'PAUSED'].includes(upper)) {
    cls = 'badge-warning';
  } else if (['EXPIRED', 'UNPAID', 'OVERDUE', 'FAILED', 'REJECTED', 'BLOCKED'].includes(upper)) {
    cls = 'badge-error';
  }

  return <span className={`badge ${cls}`}>{status}</span>;
};
