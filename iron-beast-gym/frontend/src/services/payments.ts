import { apiFetch } from './api';

export const paymentsApi = {
  getInvoices: () => apiFetch<{ invoices: Record<string, string>[] }>('/invoices'),
  getPayments: () => apiFetch<{ payments: Record<string, string>[] }>('/payments'),
  getMonthlyReport: (month?: string) =>
    apiFetch<{ month: string; rows: any[] }>(`/reports/monthly${month ? `?month=${month}` : ''}`),
  recordCash: (payload: { invoice_id: string; member_id: string; amount_inr: number; notes?: string }) =>
    apiFetch('/payments/cash', { method: 'POST', body: JSON.stringify(payload) }),
  recordManualUpi: (payload: {
    invoice_id: string;
    member_id: string;
    amount_inr: number;
    transaction_reference: string;
    notes?: string;
  }) => apiFetch('/payments/manual-upi', { method: 'POST', body: JSON.stringify(payload) }),
  createOrder: (invoice_id: string, amount_inr?: number) =>
    apiFetch<{ order: any }>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ invoice_id, amount_inr }),
    }),
  verifyCheckout: (payload: any) =>
    apiFetch('/payments/verify-checkout', { method: 'POST', body: JSON.stringify(payload) }),
  remindPendingDues: () =>
    apiFetch<{ sentCount: number; skippedCount: number; details: any[] }>('/payments/remind-dues', { method: 'POST' }),
  addFine: (payload: { member_id: string; amount_inr: number; reason: string }) =>
    apiFetch<{ invoice: any }>('/invoices/fine', { method: 'POST', body: JSON.stringify(payload) }),
  applyGraceFines: (fine_percent: number) =>
    apiFetch<{ graceDays: number; finePercent: number; appliedCount: number; applied: any[] }>(
      '/invoices/apply-grace-fines',
      { method: 'POST', body: JSON.stringify({ fine_percent }) }
    ),
  createUpcomingInvoice: () =>
    apiFetch<{ invoice: any }>('/invoices/upcoming', { method: 'POST' }),
};
