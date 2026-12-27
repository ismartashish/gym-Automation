import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { filterByGym, sheetsService } from '../services/sheets.service';
import { createMemberSchema, createPlanSchema } from '../utils/validation';
import { generateId, generateMemberCode, nowIso, todayKolkata } from '../utils/ids';
import { createInvoiceForMember } from '../services/billing.service';
import { logAudit } from '../services/audit.service';

const router = Router();

router.get('/plans', authenticate, async (_req, res, next) => {
  try {
    const plans = await sheetsService.getRows('Plans');
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

router.post('/plans', authenticate, requireRole('OWNER'), async (req, res, next) => {
  try {
    const parsed = createPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const now = nowIso();
    const plan = await sheetsService.appendRow('Plans', {
      plan_id: generateId('PLAN'),
      plan_name: parsed.data.plan_name,
      duration_months: String(parsed.data.duration_months),
      fee_inr: String(parsed.data.fee_inr),
      joining_fee_inr: String(parsed.data.joining_fee_inr),
      description: parsed.data.description,
      active: String(parsed.data.active),
      created_at: now,
      updated_at: now,
    });

    await logAudit({
      actorUserId: req.user!.user_id,
      action: 'PLAN_CREATED',
      entityType: 'Plan',
      entityId: plan.plan_id,
      after: plan,
    });

    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

router.get('/members', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').toLowerCase();
    const status = String(req.query.status || '');
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '50'), 10)));

    let members = filterByGym(await sheetsService.getRows('Members'), req.user!.gym_id);
    if (search) {
      members = members.filter(
        (m) =>
          m.full_name.toLowerCase().includes(search) ||
          m.phone_e164.includes(search) ||
          m.member_code.toLowerCase().includes(search)
      );
    }
    if (status) {
      members = members.filter((m) => m.member_status === status);
    }

    const total = members.length;
    const paginated = members.slice((page - 1) * limit, page * limit);
    res.json({ members: paginated, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.post('/members', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const parsed = createMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const existing = await sheetsService.getRows('Members', true);
    if (existing.some((m) => m.phone_e164 === parsed.data.phone_e164)) {
      res.status(409).json({ error: 'A member with this phone number already exists' });
      return;
    }

    const plans = await sheetsService.getRows('Plans');
    const plan = plans.find((p) => p.plan_id === parsed.data.plan_id);
    if (!plan) {
      res.status(400).json({ error: 'Invalid plan_id' });
      return;
    }

    const now = nowIso();
    const today = todayKolkata();
    const durationMonths = parseInt(plan.duration_months || '1', 10);
    const endDate = new Date(today);
    endDate.setMonth(endDate.getMonth() + durationMonths);
    const membershipEnd = endDate.toISOString().slice(0, 10);

    const memberId = generateId('MEM');
    const memberCode = generateMemberCode(existing.length + 1);

    const member = await sheetsService.appendRow('Members', {
      member_id: memberId,
      member_code: memberCode,
      full_name: parsed.data.full_name,
      phone_e164: parsed.data.phone_e164,
      email: parsed.data.email || '',
      joining_date: today,
      plan_id: parsed.data.plan_id,
      custom_fee_inr: parsed.data.custom_fee_inr !== undefined ? String(parsed.data.custom_fee_inr) : '',
      membership_start: today,
      membership_end: membershipEnd,
      member_status: 'ACTIVE',
      whatsapp_opt_in: String(parsed.data.whatsapp_opt_in),
      whatsapp_opt_in_at: parsed.data.whatsapp_opt_in ? now : '',
      marketing_opt_in: String(parsed.data.marketing_opt_in),
      marketing_opt_in_at: parsed.data.marketing_opt_in ? now : '',
      reference_selfie_drive_file_id: '',
      face_provider_customer_id: '',
      biometric_consent: String(parsed.data.biometric_consent),
      biometric_consent_at: parsed.data.biometric_consent ? now : '',
      consent_version: parsed.data.biometric_consent ? 'v1.0' : '',
      created_at: now,
      updated_at: now,
      gym_id: req.user!.gym_id || 'GYM_IRON_BEAST',
    });

    // Create User login record for Member
    await sheetsService.appendRow('Users', {
      user_id: generateId('USR'),
      phone_e164: parsed.data.phone_e164,
      role: 'MEMBER',
      member_id: memberId,
      auth_provider: 'OTP',
      auth_subject_id: '',
      is_active: 'true',
      failed_login_count: '0',
      locked_until: '',
      last_login_at: '',
      created_at: now,
      updated_at: now,
    });

    // Create initial invoice
    await createInvoiceForMember({
      memberId,
      planId: parsed.data.plan_id,
      billingStart: today,
      billingEnd: membershipEnd,
      dueDate: today,
      customFeeInr: parsed.data.custom_fee_inr,
    });

    await logAudit({
      actorUserId: req.user!.user_id,
      action: 'MEMBER_REGISTERED',
      entityType: 'Member',
      entityId: memberId,
      after: { member_code: memberCode, full_name: parsed.data.full_name },
    });

    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

router.get('/members/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user!.role === 'MEMBER' && req.user!.member_id !== id) {
      res.status(403).json({ error: 'You can only view your own profile' });
      return;
    }

    const members = await sheetsService.getRows('Members');
    const member = members.find((m) => m.member_id === id);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }

    res.json({ member });
  } catch (err) {
    next(err);
  }
});

router.put('/members/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user!.role === 'MEMBER' && req.user!.member_id !== id) {
      res.status(403).json({ error: 'You can only update your own profile' });
      return;
    }

    const allowedFields =
      req.user!.role === 'MEMBER'
        ? ['email', 'whatsapp_opt_in', 'marketing_opt_in']
        : ['full_name', 'email', 'plan_id', 'member_status', 'membership_end', 'whatsapp_opt_in', 'marketing_opt_in'];

    const updates: Record<string, string> = { updated_at: nowIso() };
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = String(req.body[key]);
      }
    }

    const updated = await sheetsService.updateRowByKey('Members', 'member_id', id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }

    res.json({ member: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
