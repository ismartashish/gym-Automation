import { env } from '../config/env';
import { generateId } from '../utils/ids';

export interface SelfieVerificationResult {
  liveness_status: 'PASSED' | 'FAILED' | 'PENDING_REVIEW';
  face_match_status: 'MATCHED' | 'MISMATCH' | 'PENDING_REVIEW';
  verification_provider: string;
  verification_reference: string;
  confidence: number;
  reason?: string;
}

/**
 * External liveness & face-match provider adapter.
 * In production, if no real provider is configured, attempts are marked PENDING_REVIEW
 * and NEVER silently marked VERIFIED.
 */
export async function verifyLiveSelfie(params: {
  memberId: string;
  referenceSelfieDriveFileId: string;
  liveImageBase64: string;
}): Promise<SelfieVerificationResult> {
  const refId = generateId('VER');

  if (!params.liveImageBase64 || params.liveImageBase64.length < 100) {
    return {
      liveness_status: 'FAILED',
      face_match_status: 'MISMATCH',
      verification_provider: env.SELFIE_PROVIDER || 'unconfigured',
      verification_reference: refId,
      confidence: 0,
      reason: 'Face not detected in captured image.',
    };
  }

  if (env.MOCK_MODE && env.SELFIE_PROVIDER === 'mock') {
    return {
      liveness_status: 'PASSED',
      face_match_status: 'MATCHED',
      verification_provider: 'mock',
      verification_reference: refId,
      confidence: 0.98,
    };
  }

  if (!env.SELFIE_PROVIDER_API_KEY || !env.SELFIE_PROVIDER_BASE_URL) {
    return {
      liveness_status: 'PENDING_REVIEW',
      face_match_status: 'PENDING_REVIEW',
      verification_provider: env.SELFIE_PROVIDER || 'unconfigured',
      verification_reference: refId,
      confidence: 0,
      reason: 'Live biometric verification provider not configured; queued for staff review.',
    };
  }

  // Production HTTP call to configured liveness + face-match provider
  const response = await fetch(`${env.SELFIE_PROVIDER_BASE_URL}/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.SELFIE_PROVIDER_API_KEY}`,
    },
    body: JSON.stringify({
      customer_id: params.memberId,
      reference_file_id: params.referenceSelfieDriveFileId,
      live_image_base64: params.liveImageBase64,
    }),
  });

  if (!response.ok) {
    throw new Error(`Selfie provider error: ${response.status}`);
  }

  const data = (await response.json()) as {
    liveness_passed: boolean;
    face_matched: boolean;
    confidence: number;
    reference_id?: string;
    reason?: string;
  };

  return {
    liveness_status: data.liveness_passed ? 'PASSED' : 'FAILED',
    face_match_status: data.face_matched ? 'MATCHED' : 'MISMATCH',
    verification_provider: env.SELFIE_PROVIDER,
    verification_reference: data.reference_id || refId,
    confidence: data.confidence ?? 0,
    reason: data.reason,
  };
}
