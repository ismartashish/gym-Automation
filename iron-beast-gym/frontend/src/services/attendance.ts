import { apiFetch } from './api';

export const attendanceApi = {
  getCurrentQr: () => apiFetch<{ session: { qr_session_id: string; token: string; expires_at: string; ttl_seconds: number } }>('/qr/current'),
  rotateQr: () => apiFetch<{ session: any }>('/qr/session', { method: 'POST' }),
  verifyQr: (token: string) =>
    apiFetch<{ valid: boolean; qr_session_id: string }>('/attendance/verify-qr', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  verifyLocation: (lat: number, lng: number, accuracy_m: number) =>
    apiFetch<{ verified: boolean; distance_m: number; accuracy_m: number }>('/attendance/verify-location', {
      method: 'POST',
      body: JSON.stringify({ lat, lng, accuracy_m }),
    }),
  verifySelfie: (live_image_base64: string) =>
    apiFetch<{
      liveness_status: string;
      face_match_status: string;
      verification_provider: string;
      verification_reference: string;
    }>('/attendance/verify-selfie', {
      method: 'POST',
      body: JSON.stringify({ live_image_base64 }),
    }),
  finalize: (payload: any) =>
    apiFetch<{ message: string; attendance: any }>('/attendance/finalize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getHistory: () => apiFetch<{ attendance: Record<string, string>[] }>('/attendance'),
};
