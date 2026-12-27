import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { filterByGym, sheetsService } from '../services/sheets.service';
import { driveService } from '../services/drive.service';
import { distributeOffer } from '../services/offers.service';
import { generateId, nowIso } from '../utils/ids';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', authenticate, async (req, res, next) => {
  try {
    const offers = filterByGym(await sheetsService.getRows('Offers'), req.user!.gym_id).filter(
      (o) => o.offer_status !== 'DELETED'
    );
    const distributions = await sheetsService.getRows('Offer_Distribution');

    const enriched = offers.map((o) => {
      const dists = distributions.filter((d) => d.offer_id === o.offer_id);
      return {
        ...o,
        stats: {
          recipients: dists.length,
          delivered: dists.filter((d) => d.delivery_status === 'SENT' || d.delivery_status === 'DELIVERED').length,
          clicks: dists.filter((d) => Boolean(d.clicked_at)).length,
          redemptions: dists.filter((d) => Boolean(d.redeemed_at)).length,
        },
      };
    });

    res.json({ offers: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('OWNER'), upload.single('poster'), async (req, res, next) => {
  try {
    let driveFileId = req.body.drive_file_id || '';
    if (req.file) {
      driveFileId = await driveService.uploadFile(
        '',
        `offer_${Date.now()}_${req.file.originalname}`,
        req.file.mimetype,
        req.file.buffer
      );
    }

    const now = nowIso();
    const offer = await sheetsService.appendRow('Offers', {
      offer_id: generateId('OFF'),
      title: req.body.title || 'Untitled Offer',
      description: req.body.description || '',
      coupon_code: req.body.coupon_code || '',
      discount_type: req.body.discount_type || 'PERCENTAGE',
      discount_value: String(req.body.discount_value || '0'),
      starts_at: req.body.starts_at || now.slice(0, 10),
      ends_at: req.body.ends_at || now.slice(0, 10),
      target_segment: req.body.target_segment || 'ALL_ACTIVE',
      drive_file_id: driveFileId,
      whatsapp_template_name: req.body.whatsapp_template_name || 'iron_beast_promo_v1',
      offer_status: 'ACTIVE',
      usage_limit: String(req.body.usage_limit || '100'),
      created_by: req.user!.user_id,
      created_at: now,
      updated_at: now,
      gym_id: req.user!.gym_id || 'GYM_IRON_BEAST',
    });

    res.status(201).json({ offer });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/distribute', authenticate, requireRole('OWNER'), async (req, res, next) => {
  try {
    const result = await distributeOffer(req.params.id, req.body.custom_member_ids);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRole('OWNER'), async (req, res, next) => {
  try {
    const updated = await sheetsService.updateRowByKey('Offers', 'offer_id', req.params.id, {
      offer_status: 'DELETED',
      updated_at: nowIso(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Offer not found' });
      return;
    }
    res.json({ status: 'deleted', offer_id: req.params.id });
  } catch (err) {
    next(err);
  }
});

router.get('/poster/:fileId', authenticate, async (req, res, next) => {
  try {
    const file = await driveService.getFileStream(req.params.fileId);
    if (!file) {
      res.status(404).json({ error: 'Poster not found' });
      return;
    }
    res.setHeader('Content-Type', file.mimeType);
    file.stream.pipe(res);
  } catch (err) {
    next(err);
  }
});

export default router;
