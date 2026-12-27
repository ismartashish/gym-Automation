import { Router } from 'express';
import { env } from '../config/env';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { sheetsService } from '../services/sheets.service';
import { nowIso, todayKolkata } from '../utils/ids';
import { sendWhatsAppTemplate } from '../services/whatsapp.service';
import { logAudit } from '../services/audit.service';

const router = Router();

router.get('/admin/settings', authenticate, requireRole('OWNER'), async (_req, res, next) => {
  try {
    const settings = await sheetsService.getRows('Settings');
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/settings', authenticate, requireRole('OWNER'), async (req, res, next) => {
  try {
    const { key, value } = req.body;
    if (!key || value === undefined) {
      res.status(400).json({ error: 'key and value are required' });
      return;
    }
    const updated = await sheetsService.updateRowByKey('Settings', 'key', key, {
      value: String(value),
      updated_at: nowIso(),
      updated_by: req.user!.user_id,
    });
    res.json({ setting: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/internal/jobs/daily', async (req, res, next) => {
  try {
    const secret = req.headers['x-job-secret'];
    if (secret !== env.JOB_SECRET) {
      res.status(401).json({ error: 'Unauthorized job invocation' });
      return;
    }

    const today = todayKolkata();
    const members = await sheetsService.getRows('Members', true);
    let remindersSent = 0;

    for (const m of members) {
      if (m.whatsapp_opt_in !== 'true' || !m.membership_end) continue;
      if (m.membership_end === today) {
        await sendWhatsAppTemplate({
          memberId: m.member_id,
          phoneE164: m.phone_e164,
          messageType: 'EXPIRY_DAY',
          templateName: 'iron_beast_expiry_notice',
        });
        remindersSent++;
      }
    }

    await logAudit({
      actorUserId: 'SYSTEM_JOB',
      action: 'DAILY_JOB_EXECUTED',
      entityType: 'System',
      entityId: today,
      after: { reminders_sent: remindersSent },
    });

    res.json({ status: 'ok', date: today, reminders_sent: remindersSent });
  } catch (err) {
    next(err);
  }
});

export default router;
