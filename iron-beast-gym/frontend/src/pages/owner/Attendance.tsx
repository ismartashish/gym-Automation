import React, { useEffect, useState } from 'react';
import { attendanceApi } from '../../services/attendance';
import { DataTable, Column } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';

export const Attendance: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    attendanceApi.getHistory().then((r) => setRows(r.attendance)).catch(console.error);
  }, []);

  const columns: Column<any>[] = [
    { key: 'local_date', header: 'Date' },
    { key: 'member_id', header: 'Member ID' },
    { key: 'checkin_at', header: 'Check-In Time', render: (r) => new Date(r.checkin_at).toLocaleTimeString() },
    { key: 'gps_distance_m', header: 'Distance (m)' },
    { key: 'liveness_status', header: 'Liveness', render: (r) => <StatusBadge status={r.liveness_status} /> },
    { key: 'verification_status', header: 'Status', render: (r) => <StatusBadge status={r.verification_status} /> },
  ];

  return <DataTable columns={columns} data={rows} emptyText="No attendance records yet." />;
};
