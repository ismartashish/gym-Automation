import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { sheetsService } from '../services/sheets.service';
import { authRateLimiter } from '../middleware/rate-limit.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { phoneE164Schema } from '../utils/validation';
import { generateId, nowIso } from '../utils/ids';

const router = Router();
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

router.post('/send-otp', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = phoneE164Schema.safeParse(req.body.phone_e164);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const phone = parsed.data;
    const users = await sheetsService.getRows('Users', true);
    const user = users.find((u) => u.phone_e164 === phone && u.is_active === 'true');
    if (!user) {
      res.status(404).json({ error: 'No active account found for this phone number' });
      return;
    }

    const otp = env.MOCK_MODE ? '123456' : String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(phone, { otp, expiresAt: Date.now() + 5 * 60_000 });

    res.json({
      message: 'OTP sent successfully',
      ...(env.MOCK_MODE ? { mock_otp_hint: '123456' } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-otp', authRateLimiter, async (req, res, next) => {
  try {
    const { phone_e164, otp } = req.body;
    const parsed = phoneE164Schema.safeParse(phone_e164);
    if (!parsed.success || !otp) {
      res.status(400).json({ error: 'Valid phone_e164 and otp are required' });
      return;
    }

    const record = otpStore.get(parsed.data);
    if (!record || record.expiresAt < Date.now() || record.otp !== String(otp)) {
      res.status(401).json({ error: 'Invalid or expired OTP' });
      return;
    }
    otpStore.delete(parsed.data);

    const users = await sheetsService.getRows('Users', true);
    const user = users.find((u) => u.phone_e164 === parsed.data && u.is_active === 'true');
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await sheetsService.updateRowByKey('Users', 'user_id', user.user_id, {
      last_login_at: nowIso(),
      failed_login_count: '0',
      updated_at: nowIso(),
    });

    const token = jwt.sign(
      {
        user_id: user.user_id,
        phone_e164: user.phone_e164,
        role: user.role,
        member_id: user.member_id || undefined,
        gym_id: user.auth_subject_id || 'GYM_IRON_BEAST',
      },
      env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        phone_e164: user.phone_e164,
        role: user.role,
        member_id: user.member_id || null,
        gym_id: user.auth_subject_id || 'GYM_IRON_BEAST',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.post('/register-gym', authRateLimiter, async (req, res, next) => {
  try {
    const { gym_name, branch_location, phone_e164 } = req.body;
    const cleanedPhone = String(phone_e164 || '').replace(/[\s-]/g, '');
    const parsed = phoneE164Schema.safeParse(cleanedPhone);
    if (!gym_name || !parsed.success) {
      res.status(400).json({ error: 'Valid gym_name and E.164 phone_e164 are required' });
      return;
    }

    const users = await sheetsService.getRows('Users', true);
    if (users.some((u) => u.phone_e164 === parsed.data)) {
      res.status(409).json({ error: 'An account with this phone number already exists' });
      return;
    }

    const gymId = generateId('GYM');
    const userId = generateId('USR');
    const now = nowIso();

    await sheetsService.appendRow('Users', {
      user_id: userId,
      phone_e164: parsed.data,
      role: 'OWNER',
      member_id: '',
      auth_provider: 'OTP',
      auth_subject_id: gymId,
      is_active: 'true',
      failed_login_count: '0',
      locked_until: '',
      last_login_at: now,
      created_at: now,
      updated_at: now,
    });

    const token = jwt.sign(
      { user_id: userId, phone_e164: parsed.data, role: 'OWNER', gym_id: gymId },
      env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      gym_name,
      branch_location: branch_location || '',
      user: {
        user_id: userId,
        phone_e164: parsed.data,
        role: 'OWNER',
        member_id: null,
        gym_id: gymId,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
