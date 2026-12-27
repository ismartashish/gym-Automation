import React, { useEffect, useState } from 'react';
import { attendanceApi } from '../../services/attendance';
import { StatusBadge } from '../../components/StatusBadge';

export const AttendanceHistory: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    attendanceApi.getHistory().then((r) => setRows(r.attendance)).catch(console.error);
  }, []);

  return (
    <div className="mobile-content">
      <h3>My Attendance History</h3>
      {rows.map((r) => (
        <div key={r.attendance_id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div><strong>{r.local_date}</strong></div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {new Date(r.checkin_at).toLocaleTimeString()}
            </div>
          </div>
          <StatusBadge status={r.verification_status} />
        </div>
      ))}
    </div>
  );
};
