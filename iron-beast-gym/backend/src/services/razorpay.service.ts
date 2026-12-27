import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import { generateId } from '../utils/ids';

class RazorpayService {
  private instance: Razorpay | null = null;

  private getClient(): Razorpay {
    if (this.instance) return this.instance;
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay credentials are not configured');
    }
    this.instance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
    return this.instance;
  }

  async createOrder(amountPaise: number, receiptId: string, notes: Record<string, string> = {}) {
    if (env.MOCK_MODE) {
      return {
        id: generateId('order_mock'),
        amount: amountPaise,
        currency: 'INR',
        receipt: receiptId,
        status: 'created',
      };
    }

    const client = this.getClient();
    return client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: receiptId,
      notes,
    });
  }

  verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (env.MOCK_MODE && signature === 'mock_valid_signature') return true;
    if (!env.RAZORPAY_KEY_SECRET) return false;

    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return expected === signature;
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
    if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');
    return expected === signature;
  }
}

export const razorpayService = new RazorpayService();
