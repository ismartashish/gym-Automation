import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { qrService } from '../services/qr.service';

const router = Router();

router.get('/current', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const session = await qrService.getOrCreateCurrentSession(req.user!.user_id);
    res.json({ session });
  } catch (err) {
    next(err);
  }
});

router.post('/session', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    await qrService.revokeCurrentSession();
    const session = await qrService.getOrCreateCurrentSession(req.user!.user_id);
    res.json({ session });
  } catch (err) {
    next(err);
  }
});

router.post('/revoke', authenticate, requireRole('OWNER'), async (_req, res, next) => {
  try {
    await qrService.revokeCurrentSession();
    res.json({ message: 'QR session revoked' });
  } catch (err) {
    next(err);
  }
});

export default router;
