/**
 * DORMANT FEATURE — intentionally not imported by production screens.
 * Preserve for possible future product re-evaluation; do not expose or activate without security and backend review.
 */
import { api } from '../../../shared/api/client';

export type ContactMatch = {
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  matchedPhone?: string;
  onConvia: true;
};

export function matchContacts(phones: string[]) {
  return api.post<{
    matches: ContactMatch[];
    matchedCount: number;
    scanned: number;
    policy: string;
    message?: string;
  }>('/contacts/match', { phones });
}
