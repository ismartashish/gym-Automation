import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { paymentsApi } from '../../services/payments';
import { PaymentTable } from '../../components/PaymentTable';

export const Dues: React.FC = () => {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [details, setDetails] = useState<any[]>([]);
  const [showFine, setShowFine] = useState(false);
  const [fineForm, setFineForm] = useState({ member_id: 'MEM_001', amount_inr: 100, reason: 'Late Fee' });
  const [gracePercent, setGracePercent] = useState(10);

  const load = () => {
    paymentsApi.getMonthlyReport(month).then((r) => setRows(r.rows)).catch(console.error);
  };

  useEffect(() => {
    load();
    apiFetch<{ members: any[] }>('/members').then((r) => setMembers(r.members)).catch(console.error);
  }, [month]);

  const handleAddFine = async (e: React.FormEvent) => {
    e.preventDefault();
    await paymentsApi.addFine(fineForm);
    setShowFine(false);
    setStatusMsg(`Fine of ₹${fineForm.amount_inr} added for ${fineForm.member_id}.`);
    load();
  };

  const handleApplyGraceFines = async () => {
    setSending(true);
    setStatusMsg('');
    try {
      const res = await paymentsApi.applyGraceFines(gracePercent);
      setStatusMsg(
        `Applied ${res.finePercent}% late fine to ${res.appliedCount} member(s) past ${res.graceDays}-day grace period & sent WhatsApp notices.`
      );
      load();
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleRemindAll = async () => {
    setSending(true);
    setStatusMsg('');
    try {
      const res = await paymentsApi.remindPendingDues();
      setDetails(res.details || []);
      setStatusMsg(`WhatsApp payment reminders sent to ${res.sentCount} member(s) (${res.skippedCount} skipped/opted-out).`);
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Billing Month:</label>
          <input
            type="month"
            className="input"
            style={{ maxWidth: '200px' }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="number"
            className="input"
            style={{ width: '76px' }}
            min={1}
            max={100}
            value={gracePercent}
            onChange={(e) => setGracePercent(Number(e.target.value))}
            title="Grace-period late fine %"
          />
          <button className="btn btn-secondary" onClick={handleApplyGraceFines} disabled={sending}>
            Apply {gracePercent}% Grace Fine &amp; Notify
          </button>
          <button className="btn btn-secondary" onClick={() => setShowFine(!showFine)}>
            <Plus size={16} />
            {showFine ? 'Cancel' : 'Add Fine / Late Fee'}
          </button>
          <button className="btn btn-primary" onClick={handleRemindAll} disabled={sending}>
            <MessageSquare size={16} />
            {sending ? 'Sending...' : 'Send WhatsApp to All Pending Dues'}
          </button>
        </div>
      </div>

      {showFine && (
        <form className="glass-card" onSubmit={handleAddFine} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="input"
            style={{ maxWidth: '220px' }}
            value={fineForm.member_id}
            onChange={(e) => setFineForm({ ...fineForm, member_id: e.target.value })}
          >
            {members.map((m) => (
              <option key={m.member_id} value={m.member_id}>
                {m.full_name} ({m.member_code})
              </option>
            ))}
          </select>
          <input
            className="input"
            type="number"
            style={{ maxWidth: '140px' }}
            placeholder="Amount ₹"
            value={fineForm.amount_inr}
            onChange={(e) => setFineForm({ ...fineForm, amount_inr: Number(e.target.value) })}
          />
          <input
            className="input"
            style={{ maxWidth: '220px' }}
            placeholder="Reason (e.g. Late Fee)"
            value={fineForm.reason}
            onChange={(e) => setFineForm({ ...fineForm, reason: e.target.value })}
          />
          <button className="btn btn-primary" type="submit">Save Fine</button>
        </form>
      )}

      {statusMsg && (
        <div className="glass-card" style={{ borderColor: 'var(--accent)', color: 'var(--accent)', padding: '12px 16px' }}>
          <div>{statusMsg}</div>
          {details.length > 0 && (
            <div style={{ marginTop: '8px', display: 'grid', gap: '4px', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
              {details.map((d) => (
                <div key={d.member_id}>
                  <strong>{d.member_name}</strong> ({d.periods.join(', ')}): Due {d.total_due} − Paid {d.total_paid} = <strong>Balance {d.total_balance}</strong> [{d.status}]
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <PaymentTable rows={rows} />
    </div>
  );
};
