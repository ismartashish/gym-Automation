import crypto from 'crypto';
import { env } from '../config/env';
import { sheetsService } from './sheets.service';
import { generateId, nowIso, sha256 } from '../utils/ids';

interface ActiveQrSession {
  qr_session_id: string;
  token: string;
  expires_at: string;
  ttl_seconds: number;
}

class QrService {
  private currentSession: ActiveQrSession | null = null;

  async getOrCreateCurrentSession(issuedByUserId = 'SYSTEM'): Promise<ActiveQrSession> {
    const now = Date.now();
    if (this.currentSession && new Date(this.currentSession.expires_at).getTime() > now + 3000) {
      return this.currentSession;
    }

    const sessionId = generateId('QR');
    const rawNonce = crypto.randomBytes(16).toString('hex');
    const payload = `${sessionId}.${rawNonce}.${env.GYM_NAME}`;
    const signature = crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(payload)
      .digest('hex')
      .slice(0, 16);
    const token = `${sessionId}.${rawNonce}.${signature}`;
    const issuedAt = nowIso();
    const expiresAt = new Date(now + env.QR_TTL_SECONDS * 1000).toISOString();

    await sheetsService.appendRow('QR_Sessions', {
      qr_session_id: sessionId,
      token_hash: sha256(token),
      issued_by_user_id: issuedByUserId,
      issued_at: issuedAt,
      expires_at: expiresAt,
      session_status: 'ACTIVE',
      branch_id: 'CONTAI_MAIN',
      scans_count: '0',
      created_at: issuedAt,
    });

    this.currentSession = {
      qr_session_id: sessionId,
      token,
      expires_at: expiresAt,
      ttl_seconds: env.QR_TTL_SECONDS,
    };
    return this.currentSession;
  }

  async validateQrToken(token: string): Promise<{ valid: boolean; qr_session_id?: string; reason?: string }> {
    if (!token || !token.includes('.')) {
      return { valid: false, reason: 'Invalid QR format' };
    }

    const [sessionId] = token.split('.');
    const tokenHash = sha256(token);
    const sessions = await sheetsService.getRows('QR_Sessions', true);
    const session = sessions.find((s) => s.qr_session_id === sessionId);

    if (!session || session.token_hash !== tokenHash) {
      return { valid: false, reason: 'Invalid QR' };
    }
    if (session.session_status !== 'ACTIVE') {
      return { valid: false, reason: 'QR session revoked' };
    }
    if (new Date(session.expires_at).getTime() < Date.now()) {
      return { valid: false, reason: 'QR expired' };
    }

    return { valid: true, qr_session_id: sessionId };
  }

  async revokeCurrentSession(): Promise<void> {
    if (!this.currentSession) return;
    await sheetsService.updateRowByKey('QR_Sessions', 'qr_session_id', this.currentSession.qr_session_id, {
      session_status: 'REVOKED',
    });
    this.currentSession = null;
  }
}

export const qrService = new QrService();
