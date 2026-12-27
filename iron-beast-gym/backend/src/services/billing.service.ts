import { sheetsService } from './sheets.service';
import { generateId, nowIso } from '../utils/ids';
import { inrToPaise } from '../utils/money';
import { logAudit } from './audit.service';
import { sendWhatsAppTemplate } from './whatsapp.service';

export async function recordCapturedPayment(params: {
  invoiceId: string;
  memberId: string;
  amountPaise: number;
  paymentMethod: 'UPI' | 'CASH' | 'CARD';
  paymentProvider: 'RAZORPAY' | 'MANUAL';
  providerOrderId?: string;
  providerPaymentId?: string;
  transactionReference?: string;
  enteredByUserId: string;
  notes?: string;
  idempotencyKey: string;
}) {
  const existingPayments = await sheetsService.getRows('Payments', true);
  const dup = existingPayments.find((p) => p.idempotency_key === params.idempotencyKey);
  if (dup) {
    return { payment: dup, duplicate: true };
  }

  const invoices = await sheetsService.getRows('Invoices', true);
  const invoice = invoices.find((i) => i.invoice_id === params.invoiceId);
  if (!invoice) {
    throw new Error('Invoice not found');
  }

  const now = nowIso();
  const payment = await sheetsService.appendRow('Payments', {
    payment_id: generateId('PAY'),
    invoice_id: params.invoiceId,
    member_id: params.memberId,
    amount_paise: String(params.amountPaise),
    payment_method: params.paymentMethod,
    payment_provider: params.paymentProvider,
    provider_order_id: params.providerOrderId || '',
    provider_payment_id: params.providerPaymentId || '',
    transaction_reference: params.transactionReference || '',
    payment_status: 'CAPTURED',
    received_at: now,
    entered_by_user_id: params.enteredByUserId,
    receipt_drive_file_id: '',
    notes: params.notes || '',
    idempotency_key: params.idempotencyKey,
    created_at: now,
  });

  const prevPaid = parseInt(invoice.amount_paid_paise || '0', 10);
  const finalAmount = parseInt(invoice.final_amount_paise || '0', 10);
  const newPaid = prevPaid + params.amountPaise;
  const newBalance = Math.max(0, finalAmount - newPaid);
  const newStatus = newBalance === 0 ? 'PAID' : 'PARTIAL';

  await sheetsService.updateRowByKey('Invoices', 'invoice_id', params.invoiceId, {
    amount_paid_paise: String(newPaid),
    balance_paise: String(newBalance),
    invoice_status: newStatus,
    updated_at: now,
  });

  // Activate or extend membership if paid in full
  const members = await sheetsService.getRows('Members', true);
  const member = members.find((m) => m.member_id === params.memberId);
  if (member && newStatus === 'PAID') {
    await sheetsService.updateRowByKey('Members', 'member_id', params.memberId, {
      member_status: 'ACTIVE',
      membership_start: invoice.billing_start,
      membership_end: invoice.billing_end,
      updated_at: now,
    });
  }

  await logAudit({
    actorUserId: params.enteredByUserId,
    action: 'PAYMENT_CAPTURED',
    entityType: 'Payment',
    entityId: payment.payment_id,
    after: { payment_id: payment.payment_id, amount_paise: params.amountPaise, invoice_status: newStatus },
  });

  if (member && member.whatsapp_opt_in === 'true') {
    await sendWhatsAppTemplate({
      memberId: member.member_id,
      phoneE164: member.phone_e164,
      messageType: 'PAYMENT_CONFIRMATION',
      templateName: 'iron_beast_payment_receipt',
    });
  }

  return { payment, duplicate: false, invoice_status: newStatus, balance_paise: newBalance };
}

export async function createInvoiceForMember(params: {
  memberId: string;
  planId: string;
  billingStart: string;
  billingEnd: string;
  dueDate: string;
  customFeeInr?: number;
}) {
  const plans = await sheetsService.getRows('Plans');
  const plan = plans.find((p) => p.plan_id === params.planId);
  if (!plan) throw new Error('Plan not found');

  const baseInr = params.customFeeInr !== undefined ? params.customFeeInr : parseFloat(plan.fee_inr || '0');
  const basePaise = inrToPaise(baseInr);
  const now = nowIso();

  return sheetsService.appendRow('Invoices', {
    invoice_id: generateId('INV'),
    member_id: params.memberId,
    billing_period: params.billingStart.slice(0, 7),
    billing_start: params.billingStart,
    billing_end: params.billingEnd,
    due_date: params.dueDate,
    plan_id: params.planId,
    base_amount_paise: String(basePaise),
    discount_paise: '0',
    final_amount_paise: String(basePaise),
    amount_paid_paise: '0',
    balance_paise: String(basePaise),
    invoice_status: 'UNPAID',
    generated_at: now,
    created_at: now,
    updated_at: now,
  });
}
