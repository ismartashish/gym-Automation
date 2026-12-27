import { z } from 'zod';

export const phoneE164Schema = z
  .string()
  .regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format (e.g. +919876543210)');

export const createMemberSchema = z.object({
  full_name: z.string().min(2).max(120),
  phone_e164: phoneE164Schema,
  email: z.string().email().optional().or(z.literal('')),
  plan_id: z.string().min(1),
  custom_fee_inr: z.number().nonnegative().optional(),
  whatsapp_opt_in: z.boolean().default(true),
  marketing_opt_in: z.boolean().default(false),
  biometric_consent: z.boolean().default(false),
});

export const createPlanSchema = z.object({
  plan_name: z.string().min(2).max(80),
  duration_months: z.number().int().positive(),
  fee_inr: z.number().nonnegative(),
  joining_fee_inr: z.number().nonnegative().default(0),
  description: z.string().max(300).default(''),
  active: z.boolean().default(true),
});

export const cashPaymentSchema = z.object({
  invoice_id: z.string().min(1),
  member_id: z.string().min(1),
  amount_inr: z.number().positive(),
  notes: z.string().max(300).optional(),
  transaction_reference: z.string().max(100).optional(),
});

export const manualUpiSchema = z.object({
  invoice_id: z.string().min(1),
  member_id: z.string().min(1),
  amount_inr: z.number().positive(),
  transaction_reference: z.string().min(4).max(100),
  notes: z.string().max(300).optional(),
});
