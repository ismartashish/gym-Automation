import React from 'react';
import { DataTable, Column } from './DataTable';
import { StatusBadge } from './StatusBadge';

export const PaymentTable: React.FC<{ rows: any[] }> = ({ rows }) => {
  const fmt = (paise: number) => `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
  const columns: Column<any>[] = [
    { key: 'member_name', header: 'Member' },
    { key: 'billing_period', header: 'Billing Month' },
    { key: 'due_paise', header: 'Due', render: (r) => fmt(r.due_paise) },
    { key: 'paid_paise', header: 'Paid', render: (r) => fmt(r.paid_paise) },
    { key: 'balance_paise', header: 'Balance', render: (r) => fmt(r.balance_paise) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return <DataTable columns={columns} data={rows} emptyText="No invoices for selected month." />;
};
