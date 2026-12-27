import { sheetsService } from './sheets.service';
import { generateId, nowIso, todayKolkata } from '../utils/ids';
import { logAudit } from './audit.service';

export async function checkMembershipEligibility(memberId: string): Promise<{
  eligible: boolean;
  reason?: string;
}> {
  const members = await sheetsService.getRows('Members', true);
  const member = members.find((m) => m.member_id === memberId);
  if (!member) {
    return { eligible: false, reason: 'Member not found' };
  }

  if (member.member_status === 'BLOCKED' || member.member_status === 'PAUSED') {
    return { eligible: false, reason: `Membership is ${member.member_status.toLowerCase()}` };
  }

  const today = todayKolkata();
  if (member.membership_end && member.membership_end < today) {
    const settings = await sheetsService.getRows('Settings');
    const graceRow = settings.find((s) => s.key === 'grace_period_days');
    const graceDays = graceRow ? parseInt(graceRow.value || '0', 10) : 0;

    const endMs = new Date(member.membership_end).getTime();
    const todayMs = new Date(today).getTime();
    const diffDays = Math.floor((todayMs - endMs) / (1000 * 60 * 60 * 24));

    if (diffDays > graceDays) {
      return { eligible: false, reason: 'Membership expired' };
    }
  }

  // Check duplicate daily check-in
  const settings = await sheetsService.getRows('Settings');
  const multiRow = settings.find((s) => s.key === 'allow_multiple_daily_checkins');
  const allowMultiple = multiRow?.value === 'true';

  if (!allowMultiple) {
    const attendance = await sheetsService.getRows('Attendance', true);
    const already = attendance.find(
      (a) => a.member_id === memberId && a.local_date === today && a.verification_status === 'VERIFIED'
    );
    if (already) {
      return { eligible: false, reason: 'Already checked in today' };
    }
  }

  return { eligible: true };
}

export async function recordAttendance(params: {
  memberId: string;
  qrSessionId: string;
  gpsVerified: boolean;
  gpsDistanceM: number;
  gpsAccuracyM: number;
  selfieDriveFileId: string;
  livenessStatus: string;
  faceMatchStatus: string;
  verificationProvider: string;
  verificationReference: string;
  verificationStatus: 'VERIFIED' | 'REJECTED' | 'PENDING_REVIEW';
  rejectionReason?: string;
  actorUserId: string;
}) {
  const now = nowIso();
  const row = await sheetsService.appendRow('Attendance', {
    attendance_id: generateId('ATT'),
    member_id: params.memberId,
    checkin_at: now,
    checkout_at: '',
    local_date: todayKolkata(),
    qr_session_id: params.qrSessionId,
    gps_verified: String(params.gpsVerified),
    gps_distance_m: String(params.gpsDistanceM),
    gps_accuracy_m: String(params.gpsAccuracyM),
    selfie_drive_file_id: params.selfieDriveFileId,
    liveness_status: params.livenessStatus,
    face_match_status: params.faceMatchStatus,
    verification_provider: params.verificationProvider,
    verification_reference: params.verificationReference,
    verification_status: params.verificationStatus,
    rejection_reason: params.rejectionReason || '',
    created_at: now,
  });

  await logAudit({
    actorUserId: params.actorUserId,
    action: `ATTENDANCE_${params.verificationStatus}`,
    entityType: 'Attendance',
    entityId: row.attendance_id,
    after: { member_id: params.memberId, status: params.verificationStatus },
  });

  return row;
}
