import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { filterByGym, sheetsService } from '../services/sheets.service';
import { razorpayService } from '../services/razorpay.service';
import { createInvoiceForMember, recordCapturedPayment } from '../services/billing.service';
import { cashPaymentSchema, manualUpiSchema } from '../utils/validation';
import { formatInr, inrToPaise } from '../utils/money';
import { generateId, nowIso, todayKolkata } from '../utils/ids';
import { sendWhatsAppTemplate } from '../services/whatsapp.service';
import { logAudit } from '../services/audit.service';

const router = Router();

router.get('/invoices', authenticate, async (req, res, next) => {
  try {
    let invoices = filterByGym(await sheetsService.getRows('Invoices'), req.user!.gym_id);
    if (req.user!.role === 'MEMBER') {
      invoices = invoices.filter((i) => i.member_id === req.user!.member_id);
    }
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', authenticate, async (req, res, next) => {
  try {
    let payments = filterByGym(await sheetsService.getRows('Payments'), req.user!.gym_id);
    if (req.user!.role === 'MEMBER') {
      payments = payments.filter((p) => p.member_id === req.user!.member_id);
    }
    res.json({ payments: payments.reverse() });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/cash', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const parsed = cashPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const result = await recordCapturedPayment({
      invoiceId: parsed.data.invoice_id,
      memberId: parsed.data.member_id,
      amountPaise: inrToPaise(parsed.data.amount_inr),
      paymentMethod: 'CASH',
      paymentProvider: 'MANUAL',
      transactionReference: parsed.data.transaction_reference || generateId('CASH'),
      enteredByUserId: req.user!.user_id,
      notes: parsed.data.notes,
      idempotencyKey: generateId('IDEM'),
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/manual-upi', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const parsed = manualUpiSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const result = await recordCapturedPayment({
      invoiceId: parsed.data.invoice_id,
      memberId: parsed.data.member_id,
      amountPaise: inrToPaise(parsed.data.amount_inr),
      paymentMethod: 'UPI',
      paymentProvider: 'MANUAL',
      transactionReference: parsed.data.transaction_reference,
      enteredByUserId: req.user!.user_id,
      notes: parsed.data.notes || 'Manually verified external UPI',
      idempotencyKey: `UPI_${parsed.data.transaction_reference}`,
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/create-order', authenticate, async (req, res, next) => {
  try {
    const { invoice_id, amount_inr } = req.body;
    const invoices = await sheetsService.getRows('Invoices');
    const invoice = invoices.find((i) => i.invoice_id === invoice_id);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    if (req.user!.role === 'MEMBER' && invoice.member_id !== req.user!.member_id) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const amountPaise = amount_inr ? inrToPaise(Number(amount_inr)) : parseInt(invoice.balance_paise, 10);
    if (amountPaise <= 0) {
      res.status(400).json({ error: 'Invoice has no outstanding balance' });
      return;
    }

    const order = await razorpayService.createOrder(amountPaise, invoice_id, {
      member_id: invoice.member_id,
      invoice_id,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/verify-checkout', authenticate, async (req, res, next) => {
  try {
    const { invoice_id, member_id, amount_paise, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const valid = razorpayService.verifyCheckoutSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );
    if (!valid) {
      res.status(400).json({ error: 'Invalid payment signature' });
      return;
    }

    const result = await recordCapturedPayment({
      invoiceId: invoice_id,
      memberId: member_id || req.user!.member_id!,
      amountPaise: Number(amount_paise),
      paymentMethod: 'UPI',
      paymentProvider: 'RAZORPAY',
      providerOrderId: razorpay_order_id,
      providerPaymentId: razorpay_payment_id,
      transactionReference: razorpay_payment_id,
      enteredByUserId: req.user!.user_id,
      idempotencyKey: `RZP_${razorpay_payment_id}`,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/remind-dues', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const [invoices, members] = await Promise.all([
      sheetsService.getRows('Invoices', true),
      sheetsService.getRows('Members', true),
    ]);

    const pendingInvoices = invoices.filter((i) =>
      ['UNPAID', 'PARTIAL', 'OVERDUE'].includes(i.invoice_status)
    );

    // Group all pending invoices by member_id for full calculation
    const byMember = new Map<
      string,
      { totalDuePaise: number; totalPaidPaise: number; totalBalancePaise: number; periods: string[] }
    >();

    for (const inv of pendingInvoices) {
      const curr = byMember.get(inv.member_id) || {
        totalDuePaise: 0,
        totalPaidPaise: 0,
        totalBalancePaise: 0,
        periods: [],
      };
      curr.totalDuePaise += parseInt(inv.final_amount_paise || '0', 10);
      curr.totalPaidPaise += parseInt(inv.amount_paid_paise || '0', 10);
      curr.totalBalancePaise += parseInt(inv.balance_paise || '0', 10);
      if (inv.billing_period) curr.periods.push(inv.billing_period);
      byMember.set(inv.member_id, curr);
    }

    let sentCount = 0;
    let skippedCount = 0;
    const details: Array<{
      member_id: string;
      member_name: string;
      periods: string[];
      total_due: string;
      total_paid: string;
      total_balance: string;
      status: string;
    }> = [];

    for (const [memberId, calc] of byMember.entries()) {
      const member = members.find((m) => m.member_id === memberId);
      if (!member || member.whatsapp_opt_in !== 'true') {
        skippedCount++;
        details.push({
          member_id: memberId,
          member_name: member?.full_name || memberId,
          periods: calc.periods,
          total_due: formatInr(calc.totalDuePaise),
          total_paid: formatInr(calc.totalPaidPaise),
          total_balance: formatInr(calc.totalBalancePaise),
          status: 'SKIPPED',
        });
        continue;
      }

      await sendWhatsAppTemplate({
        memberId: member.member_id,
        phoneE164: member.phone_e164,
        messageType: 'PAYMENT_REMINDER',
        templateName: 'iron_beast_payment_reminder',
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: member.full_name },
              { type: 'text', text: calc.periods.join(', ') },
              { type: 'text', text: formatInr(calc.totalDuePaise) },
              { type: 'text', text: formatInr(calc.totalPaidPaise) },
              { type: 'text', text: formatInr(calc.totalBalancePaise) },
            ],
          },
        ],
      });

      sentCount++;
      details.push({
        member_id: member.member_id,
        member_name: member.full_name,
        periods: calc.periods,
        total_due: formatInr(calc.totalDuePaise),
        total_paid: formatInr(calc.totalPaidPaise),
        total_balance: formatInr(calc.totalBalancePaise),
        status: 'SENT',
      });
    }

    await logAudit({
      actorUserId: req.user!.user_id,
      action: 'WHATSAPP_DUES_REMINDER_BULK',
      entityType: 'Invoice',
      entityId: 'BULK',
      after: { sentCount, skippedCount, details },
    });

    res.json({ sentCount, skippedCount, details });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices/fine', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const { member_id, amount_inr, reason } = req.body;
    if (!member_id || !amount_inr || Number(amount_inr) <= 0) {
      res.status(400).json({ error: 'Valid member_id and positive amount_inr are required' });
      return;
    }

    const amountPaise = inrToPaise(Number(amount_inr));
    const now = nowIso();
    const today = todayKolkata();

    const fineInvoice = await sheetsService.appendRow('Invoices', {
      invoice_id: generateId('FINE'),
      member_id,
      billing_period: `FINE (${reason || 'Late Fee'})`,
      billing_start: today,
      billing_end: today,
      due_date: today,
      plan_id: 'FINE',
      base_amount_paise: String(amountPaise),
      discount_paise: '0',
      final_amount_paise: String(amountPaise),
      amount_paid_paise: '0',
      balance_paise: String(amountPaise),
      invoice_status: 'UNPAID',
      generated_at: now,
      created_at: now,
      updated_at: now,
    });

    await logAudit({
      actorUserId: req.user!.user_id,
      action: 'FINE_ADDED',
      entityType: 'Invoice',
      entityId: fineInvoice.invoice_id,
      after: { member_id, amount_paise: amountPaise, reason },
    });

    res.status(201).json({ invoice: fineInvoice });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices/apply-grace-fines', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const finePercent = Number(req.body.fine_percent || 10);
    if (finePercent <= 0 || finePercent > 100) {
      res.status(400).json({ error: 'fine_percent must be between 1 and 100' });
      return;
    }

    const [settings, invoices, members] = await Promise.all([
      sheetsService.getRows('Settings'),
      sheetsService.getRows('Invoices', true),
      sheetsService.getRows('Members', true),
    ]);

    const graceRow = settings.find((s) => s.key === 'grace_period_days');
    const graceDays = graceRow ? parseInt(graceRow.value || '3', 10) : 3;
    const today = todayKolkata();
    const todayMs = new Date(today).getTime();
    const now = nowIso();

    const applied: Array<{ member_id: string; member_name: string; fine: string; notified: boolean }> = [];

    for (const inv of invoices) {
      if (!['UNPAID', 'PARTIAL', 'OVERDUE'].includes(inv.invoice_status) || inv.plan_id === 'FINE') continue;
      if (!inv.due_date) continue;

      const daysLate = Math.floor((todayMs - new Date(inv.due_date).getTime()) / 86400_000);
      if (daysLate <= graceDays) continue;

      const balancePaise = parseInt(inv.balance_paise || '0', 10);
      const finePaise = Math.round((balancePaise * finePercent) / 100);
      if (finePaise <= 0) continue;

      await sheetsService.appendRow('Invoices', {
        invoice_id: generateId('FINE'),
        member_id: inv.member_id,
        billing_period: `FINE (${finePercent}% Late > ${graceDays}d)`,
        billing_start: today,
        billing_end: today,
        due_date: today,
        plan_id: 'FINE',
        base_amount_paise: String(finePaise),
        discount_paise: '0',
        final_amount_paise: String(finePaise),
        amount_paid_paise: '0',
        balance_paise: String(finePaise),
        invoice_status: 'UNPAID',
        generated_at: now,
        created_at: now,
        updated_at: now,
      });

      const member = members.find((m) => m.member_id === inv.member_id);
      let notified = false;
      if (member && member.whatsapp_opt_in === 'true') {
        await sendWhatsAppTemplate({
          memberId: member.member_id,
          phoneE164: member.phone_e164,
          messageType: 'LATE_FINE_NOTICE',
          templateName: 'iron_beast_late_fine_notice',
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: member.full_name },
                { type: 'text', text: `${finePercent}%` },
                { type: 'text', text: formatInr(finePaise) },
                { type: 'text', text: formatInr(balancePaise + finePaise) },
              ],
            },
          ],
        });
        notified = true;
      }

      applied.push({
        member_id: inv.member_id,
        member_name: member?.full_name || inv.member_id,
        fine: formatInr(finePaise),
        notified,
      });
    }

    await logAudit({
      actorUserId: req.user!.user_id,
      action: 'GRACE_PERIOD_FINES_APPLIED',
      entityType: 'Invoice',
      entityId: 'BULK',
      after: { finePercent, graceDays, count: applied.length },
    });

    res.json({ graceDays, finePercent, appliedCount: applied.length, applied });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices/upcoming', authenticate, async (req, res, next) => {
  try {
    const memberId = req.user!.member_id || req.body.member_id;
    if (!memberId) {
      res.status(400).json({ error: 'member_id is required' });
      return;
    }

    const members = await sheetsService.getRows('Members');
    const member = members.find((m) => m.member_id === memberId);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }

    const plans = await sheetsService.getRows('Plans');
    const plan = plans.find((p) => p.plan_id === member.plan_id);
    const months = parseInt(plan?.duration_months || '1', 10);

    const start = new Date(member.membership_end || todayKolkata());
    start.setDate(start.getDate() + 1);
    const billingStart = start.toISOString().slice(0, 10);

    const end = new Date(start);
    end.setMonth(end.getMonth() + months);
    end.setDate(end.getDate() - 1);
    const billingEnd = end.toISOString().slice(0, 10);

    const invoices = await sheetsService.getRows('Invoices', true);
    const existing = invoices.find(
      (i) => i.member_id === memberId && i.billing_period === billingStart.slice(0, 7)
    );
    if (existing) {
      res.json({ invoice: existing });
      return;
    }

    const invoice = await createInvoiceForMember({
      memberId,
      planId: member.plan_id,
      billingStart,
      billingEnd,
      dueDate: billingStart,
      customFeeInr: member.custom_fee_inr ? parseFloat(member.custom_fee_inr) : undefined,
    });

    res.status(201).json({ invoice });
  } catch (err) {
    next(err);
  }
});

export default router;
