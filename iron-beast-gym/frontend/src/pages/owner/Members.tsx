import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { paymentsApi } from '../../services/payments';
import { DataTable, Column } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';

export const Members: React.FC = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone_e164: '+91', email: '', plan_id: 'PLAN_MONTHLY' });
  const [error, setError] = useState('');
  const [sendingDues, setSendingDues] = useState(false);
  const [duesMsg, setDuesMsg] = useState('');

  const load = () => {
    apiFetch<{ members: any[] }>(`/members?search=${encodeURIComponent(search)}`).then((r) => setMembers(r.members));
    apiFetch<{ plans: any[] }>('/plans').then((r) => setPlans(r.plans));
  };

  useEffect(() => {
    load();
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/members', { method: 'POST', body: JSON.stringify(form) });
      setShowForm(false);
      setForm({ full_name: '', phone_e164: '+91', email: '', plan_id: 'PLAN_MONTHLY' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSendDueNotifications = async () => {
    setSendingDues(true);
    setDuesMsg('');
    try {
      const res = await paymentsApi.remindPendingDues();
      setDuesMsg(`WhatsApp due notifications sent to ${res.sentCount} member(s) (${res.skippedCount} skipped).`);
    } catch (err: any) {
      setDuesMsg(`Error: ${err.message}`);
    } finally {
      setSendingDues(false);
    }
  };

  const columns: Column<any>[] = [
    { key: 'member_code', header: 'Code' },
    {
      key: 'full_name',
      header: 'Name',
      render: (r) => (
        <Link to={`/owner/members/${r.member_id}`} style={{ color: 'var(--accent)', fontWeight: 600 }}>
          {r.full_name}
        </Link>
      ),
    },
    { key: 'phone_e164', header: 'Phone' },
    { key: 'plan_id', header: 'Plan' },
    { key: 'membership_end', header: 'Expiry' },
    { key: 'member_status', header: 'Status', render: (r) => <StatusBadge status={r.member_status} /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
      <div
        className="glass-card"
        style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          padding: '14px 18px',
        }}
      >
        <input
          className="input"
          style={{ maxWidth: '340px' }}
          placeholder="Search by name, phone, or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleSendDueNotifications} disabled={sendingDues}>
            {sendingDues ? 'Sending...' : 'Send Due Notification (WhatsApp)'}
          </button>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ Register Member'}
          </button>
        </div>
      </div>

      {duesMsg && (
        <div className="glass-card" style={{ borderColor: 'var(--accent)', color: 'var(--accent)', padding: '12px 16px' }}>
          {duesMsg}
        </div>
      )}

      {showForm && (
        <form className="glass-card" onSubmit={handleCreate} style={{ display: 'grid', gap: '12px', maxWidth: '520px' }}>
          <h3>Register New Member</h3>
          {error && <div style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</div>}
          <input
            className="input"
            placeholder="Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <input
            className="input"
            placeholder="+919876543210"
            required
            value={form.phone_e164}
            onChange={(e) => setForm({ ...form, phone_e164: e.target.value })}
          />
          <input
            className="input"
            placeholder="Email (optional)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <select
            className="input"
            value={form.plan_id}
            onChange={(e) => setForm({ ...form, plan_id: e.target.value })}
          >
            {plans.map((p) => (
              <option key={p.plan_id} value={p.plan_id}>
                {p.plan_name} (₹{p.fee_inr})
              </option>
            ))}
          </select>
          <button className="btn btn-primary" type="submit">
            Save Member
          </button>
        </form>
      )}

      <div className="glass-card" style={{ padding: 0, flex: 1, overflow: 'hidden' }}>
        <DataTable columns={columns} data={members} />
      </div>
    </div>
  );
};
