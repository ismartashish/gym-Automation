import React, { useEffect, useState } from 'react';
import { paymentsApi } from '../../services/payments';
import { StatusBadge } from '../../components/StatusBadge';

export const MemberPayments: React.FC = () => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = () => paymentsApi.getInvoices().then((r) => setInvoices(r.invoices)).catch(console.error);
  useEffect(() => {
    load();
  }, []);

  const handlePayNow = async (inv: any) => {
    const { order } = await paymentsApi.createOrder(inv.invoice_id);
    await paymentsApi.verifyCheckout({
      invoice_id: inv.invoice_id,
      member_id: inv.member_id,
      amount_paise: order.amount,
      razorpay_order_id: order.id,
      razorpay_payment_id: `pay_mock_${Date.now()}`,
      razorpay_signature: 'mock_valid_signature',
    });
    setMsg('Payment confirmed!');
    load();
  };

  const handlePayUpcoming = async () => {
    const { invoice } = await paymentsApi.createUpcomingInvoice();
    if (invoice.invoice_status !== 'PAID') {
      await handlePayNow(invoice);
    } else {
      setMsg(`Upcoming period (${invoice.billing_period}) is already paid!`);
      load();
    }
  };

  return (
    <div className="mobile-content">
      <button className="btn btn-primary" onClick={handlePayUpcoming}>
        Pay for Upcoming Month (Advance Renewal)
      </button>
      {msg && <div className="card" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>{msg}</div>}
      {invoices.map((inv) => (
        <div key={inv.invoice_id} className="card" style={{ display: 'grid', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <strong>{inv.billing_period}</strong>
            <StatusBadge status={inv.invoice_status} />
          </div>
          <div>Balance: ₹{Math.round(parseInt(inv.balance_paise || '0', 10) / 100)}</div>
          {inv.invoice_status !== 'PAID' && (
            <button className="btn btn-primary" onClick={() => handlePayNow(inv)}>
              Pay Now (Razorpay)
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
