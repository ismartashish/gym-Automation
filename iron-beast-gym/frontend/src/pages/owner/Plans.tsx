import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { DataTable, Column } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';

export const Plans: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [form, setForm] = useState({ plan_name: '', duration_months: 1, fee_inr: 1000, joining_fee_inr: 0 });

  const load = () => apiFetch<{ plans: any[] }>('/plans').then((r) => setPlans(r.plans));
  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/plans', { method: 'POST', body: JSON.stringify(form) });
    setForm({ plan_name: '', duration_months: 1, fee_inr: 1000, joining_fee_inr: 0 });
    load();
  };

  const columns: Column<any>[] = [
    { key: 'plan_name', header: 'Plan Name' },
    { key: 'duration_months', header: 'Months' },
    { key: 'fee_inr', header: 'Fee (₹)' },
    { key: 'joining_fee_inr', header: 'Joining Fee (₹)' },
    { key: 'active', header: 'Status', render: (r) => <StatusBadge status={r.active === 'true' ? 'ACTIVE' : 'INACTIVE'} /> },
  ];

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <form className="card" onSubmit={handleCreate} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'end' }}>
        <input
          className="input"
          style={{ maxWidth: '200px' }}
          placeholder="Plan Name"
          required
          value={form.plan_name}
          onChange={(e) => setForm({ ...form, plan_name: e.target.value })}
        />
        <input
          className="input"
          type="number"
          style={{ maxWidth: '120px' }}
          placeholder="Months"
          value={form.duration_months}
          onChange={(e) => setForm({ ...form, duration_months: Number(e.target.value) })}
        />
        <input
          className="input"
          type="number"
          style={{ maxWidth: '140px' }}
          placeholder="Fee INR"
          value={form.fee_inr}
          onChange={(e) => setForm({ ...form, fee_inr: Number(e.target.value) })}
        />
        <button className="btn btn-primary" type="submit">
          Add Plan
        </button>
      </form>
      <DataTable columns={columns} data={plans} />
    </div>
  );
};
