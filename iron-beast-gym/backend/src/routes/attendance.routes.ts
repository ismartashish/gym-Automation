import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { qrService } from '../services/qr.service';
import { verifyGeofence } from '../services/geofence.service';
import { verifyLiveSelfie } from '../services/selfie-verification.service';
import { checkMembershipEligibility, recordAttendance } from '../services/attendance.service';
import { filterByGym, sheetsService } from '../services/sheets.service';

const router = Router();

// Step 1/2: Verify QR
router.post('/verify-qr', authenticate, async (req, res, next) => {
  try {
    const { token } = req.body;
    const result = await qrService.validateQrToken(String(token || ''));
    if (!result.valid) {
      res.status(400).json({ valid: false, error: result.reason });
      return;
    }
    res.json({ valid: true, qr_session_id: result.qr_session_id });
  } catch (err) {
    next(err);
  }
});

// Step 3: Verify GPS Location
router.post('/verify-location', authenticate, async (req, res, next) => {
  try {
    const { lat, lng, accuracy_m } = req.body;
    if (typeof lat !== 'number' || typeof lng !== 'number' || typeof accuracy_m !== 'number') {
      res.status(400).json({ verified: false, error: 'Valid lat, lng, and accuracy_m are required' });
      return;
    }

    const result = await verifyGeofence(lat, lng, accuracy_m);
    if (!result.verified) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Step 4: Verify Live Selfie
router.post('/verify-selfie', authenticate, async (req, res, next) => {
  try {
    const memberId = req.user!.member_id || req.body.member_id;
    const { live_image_base64 } = req.body;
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

    const result = await verifyLiveSelfie({
      memberId,
      referenceSelfieDriveFileId: member.reference_selfie_drive_file_id || '',
      liveImageBase64: String(live_image_base64 || ''),
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Step 5 & 6: Verify Membership & Finalize Attendance
router.post('/finalize', authenticate, async (req, res, next) => {
  try {
    const memberId = req.user!.member_id || req.body.member_id;
    const {
      qr_session_id,
      gps_verified,
      gps_distance_m,
      gps_accuracy_m,
      liveness_status,
      face_match_status,
      verification_provider,
      verification_reference,
    } = req.body;

    if (!memberId || !qr_session_id) {
      res.status(400).json({ error: 'member_id and qr_session_id are required' });
      return;
    }

    if (gps_verified !== true) {
      res.status(400).json({ error: 'GPS verification is required before finalizing attendance' });
      return;
    }

    if (liveness_status !== 'PASSED' || face_match_status !== 'MATCHED') {
      const status = liveness_status === 'PENDING_REVIEW' ? 'PENDING_REVIEW' : 'REJECTED';
      await recordAttendance({
        memberId,
        qrSessionId: qr_session_id,
        gpsVerified: true,
        gpsDistanceM: Number(gps_distance_m || 0),
        gpsAccuracyM: Number(gps_accuracy_m || 0),
        selfieDriveFileId: '',
        livenessStatus: liveness_status || 'FAILED',
        faceMatchStatus: face_match_status || 'MISMATCH',
        verificationProvider: verification_provider || 'unknown',
        verificationReference: verification_reference || '',
        verificationStatus: status,
        rejectionReason: status === 'PENDING_REVIEW' ? 'Awaiting staff review' : 'Liveness or face match failed',
        actorUserId: req.user!.user_id,
      });

      res.status(400).json({
        error: status === 'PENDING_REVIEW'
          ? 'Selfie verification pending staff review'
          : 'Identity verification failed',
        status,
      });
      return;
    }

    const eligibility = await checkMembershipEligibility(memberId);
    if (!eligibility.eligible) {
      res.status(403).json({ error: eligibility.reason });
      return;
    }

    const attendance = await recordAttendance({
      memberId,
      qrSessionId: qr_session_id,
      gpsVerified: true,
      gpsDistanceM: Number(gps_distance_m || 0),
      gpsAccuracyM: Number(gps_accuracy_m || 0),
      selfieDriveFileId: '',
      livenessStatus: 'PASSED',
      faceMatchStatus: 'MATCHED',
      verificationProvider: verification_provider || 'mock',
      verificationReference: verification_reference || '',
      verificationStatus: 'VERIFIED',
      actorUserId: req.user!.user_id,
    });

    res.status(201).json({
      message: 'Attendance Successful! Welcome to IRON BEAST. Have a great workout!',
      attendance,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    let rows = filterByGym(await sheetsService.getRows('Attendance'), req.user!.gym_id);
    if (req.user!.role === 'MEMBER') {
      rows = rows.filter((r) => r.member_id === req.user!.member_id);
    }
    res.json({ attendance: rows.reverse() });
  } catch (err) {
    next(err);
  }
});

router.post('/override', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const { member_id, reason } = req.body;
    if (!member_id || !reason) {
      res.status(400).json({ error: 'member_id and mandatory reason are required' });
      return;
    }

    const attendance = await recordAttendance({
      memberId: member_id,
      qrSessionId: 'MANUAL_OVERRIDE',
      gpsVerified: false,
      gpsDistanceM: 0,
      gpsAccuracyM: 0,
      selfieDriveFileId: '',
      livenessStatus: 'OVERRIDE',
      faceMatchStatus: 'OVERRIDE',
      verificationProvider: 'STAFF_OVERRIDE',
      verificationReference: req.user!.user_id,
      verificationStatus: 'VERIFIED',
      rejectionReason: `Override: ${reason}`,
      actorUserId: req.user!.user_id,
    });

    res.status(201).json({ attendance });
  } catch (err) {
    next(err);
  }
});

export default router;
