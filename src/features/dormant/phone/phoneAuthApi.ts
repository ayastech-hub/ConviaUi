/**
 * DORMANT FEATURE — phone-number authentication is not part of the active Convia product.
 * Preserve this adapter for possible future re-evaluation. Do not import from production auth flows.
 */
import { api } from '../../../shared/api/client';
import type { SessionTokens } from '../../../shared/api/types';

export async function sendPhoneOtp(phone: string): Promise<void> {
  await api.post('/auth/phone/send-otp', { phone }, { auth: false });
}

export async function verifyPhoneOtp(phone: string, code: string): Promise<SessionTokens> {
  return api.post<SessionTokens>('/auth/phone/verify-otp', { phone, code }, { auth: false });
}
