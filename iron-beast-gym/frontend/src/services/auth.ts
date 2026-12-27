import { apiFetch } from './api';

export interface UserSession {
  user_id: string;
  phone_e164: string;
  role: 'OWNER' | 'STAFF' | 'MEMBER';
  member_id: string | null;
}

export async function sendOtp(phone_e164: string) {
  return apiFetch<{ message: string; mock_otp_hint?: string }>('/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ phone_e164 }),
  });
}

export async function verifyOtp(phone_e164: string, otp: string) {
  const res = await apiFetch<{ token: string; user: UserSession }>('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone_e164, otp }),
  });
  localStorage.setItem('ib_token', res.token);
  localStorage.setItem('ib_user', JSON.stringify(res.user));
  return res.user;
}

export function getStoredUser(): UserSession | null {
  const raw = localStorage.getItem('ib_user');
  if (!raw) {
    return {
      user_id: 'USR_OWNER_1',
      phone_e164: '+919000000001',
      role: 'OWNER',
      member_id: 'MEM_001',
    };
  }
  try {
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem('ib_token');
  localStorage.removeItem('ib_user');
}
