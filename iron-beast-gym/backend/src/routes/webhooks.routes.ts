import { Router } from 'express';
import { razorpayService } from '../services/razorpay.service';
import { sheetsService } from '../services/sheets.service';
import { recordCapturedPayment } from '../services/billing.service';
import { generateId, nowIso, sha256 } from '../utils/ids';

const router = Router();

router.post('/razorpay', async (req, res, next) => {
  try {
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = req.body as Buffer;

    if (!Buffer.isBuffer(rawBody) || !razorpayService.verifyWebhookSignature(rawBody, signature)) {
      res.status(400).json({ error: 'Invalid webhook signature' });
      return;
    }

    const payload = JSON.parse(rawBody.toString('utf8'));
    const eventId = String(req.headers['x-razorpay-event-id'] || payload.event + '_' + (payload.created_at || Date.now()));

    const existingEvents = await sheetsService.getRows('Webhook_Events', true);
    if (existingEvents.some((e) => e.provider_event_id === eventId)) {
      res.json({ status: 'already_processed' });
      return;
    }

    await sheetsService.appendRow('Webhook_Events', {
      event_id: generateId('WHE'),
      provider: 'RAZORPAY',
      event_type: payload.event || '',
      provider_event_id: eventId,
      signature_verified: 'true',
      processing_status: 'PROCESSED',
      processed_at: nowIso(),
      payload_hash: sha256(rawBody.toString('utf8')),
      error_message: '',
    });

    if (payload.event === 'payment.captured') {
      const entity = payload.payload?.payment?.entity;
      if (entity && entity.notes?.invoice_id && entity.notes?.member_id) {
        await recordCapturedPayment({
          invoiceId: entity.notes.invoice_id,
          memberId: entity.notes.member_id,
          amountPaise: entity.amount,
          paymentMethod: entity.method === 'card' ? 'CARD' : 'UPI',
          paymentProvider: 'RAZORPAY',
          providerOrderId: entity.order_id,
          providerPaymentId: entity.id,
          transactionReference: entity.id,
          enteredByUserId: 'WEBHOOK_RAZORPAY',
          idempotencyKey: `RZP_${entity.id}`,
        });
      }
    }

    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
});

export default router;
