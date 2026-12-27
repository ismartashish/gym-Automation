import React, { useEffect, useState } from 'react';
import { paymentsApi } from '../../services/payments';
import { DataTable, Column } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';

export const Payments: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);

  useEffect(() => {
    paymentsApi.getPayments().then((r) => setPayments(r.payments)).catch(console.error);
  }, []);

  const columns: Column<any>[] = [
    { key: 'payment_id', header: 'Payment ID' },
    { key: 'member_id', header: 'Member' },
    {
      key: 'amount_paise',
      header: 'Amount',
      render: (r) => `₹${Math.round(parseInt(r.amount_paise || '0', 10) / 100).toLocaleString('en-IN')}`,
    },
    { key: 'payment_method', header: 'Method' },
    { key: 'payment_provider', header: 'Provider' },
    { key: 'payment_status', header: 'Status', render: (r) => <StatusBadge status={r.payment_status} /> },
    { key: 'received_at', header: 'Date', render: (r) => new Date(r.received_at).toLocaleDateString() },
  ];

  return <DataTable columns={columns} data={payments} emptyText="No payments recorded yet." />;
};
