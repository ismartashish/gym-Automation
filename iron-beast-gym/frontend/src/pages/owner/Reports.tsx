import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { paymentsApi } from '../../services/payments';
import { PaymentTable } from '../../components/PaymentTable';

export const Reports: React.FC = () => {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    paymentsApi.getMonthlyReport(month).then((r) => setRows(r.rows)).catch(console.error);
  }, [month]);

  const totalDue = rows.reduce((s, r) => s + (r.due_paise || 0), 0);
  const totalPaid = rows.reduce((s, r) => s + (r.paid_paise || 0), 0);
  const totalBalance = rows.reduce((s, r) => s + (r.balance_paise || 0), 0);
  const fmt = (p: number) => `₹${Math.round(p / 100).toLocaleString('en-IN')}`;

  const exportCsv = () => {
    const header = 'Member,Billing Period,Due INR,Paid INR,Balance INR,Status\n';
    const body = rows
      .map((r) => `${r.member_name},${r.billing_period},${r.due_paise / 100},${r.paid_paise / 100},${r.balance_paise / 100},${r.status}`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iron-beast-report-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Report Month:</label>
          <input type="month" className="input" style={{ maxWidth: '180px' }} value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={exportCsv}>
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', flex: 'none' }}>
        <div className="kpi-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Expected</div>
          <div className="kpi-value">{fmt(totalDue)}</div>
        </div>
        <div className="kpi-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Collected</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{fmt(totalPaid)}</div>
        </div>
        <div className="kpi-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Outstanding</div>
          <div className="kpi-value" style={{ color: 'var(--accent-orange)' }}>{fmt(totalBalance)}</div>
        </div>
      </div>

      <div className="glass-card" style={{ padding: 0, flex: 1 }}>
        <PaymentTable rows={rows} />
      </div>
    </div>
  );
};
