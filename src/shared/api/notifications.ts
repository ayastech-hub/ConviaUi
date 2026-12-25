import { api } from './client';

export type NotificationRow = {
  id: string;
  userId?: string;
  type?: string;
  title?: string;
  body?: string;
  message?: string;
  readAt?: string | null;
  read?: boolean;
  createdAt?: string;
  [key: string]: unknown;
};

export async function listNotifications(userId: string, limit = 30): Promise<NotificationRow[]> {
  const raw = await api.get<NotificationRow[] | { notifications?: NotificationRow[]; items?: NotificationRow[] }>(
    `/notifications/${userId}?limit=${limit}`,
  );
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray((raw as { notifications?: NotificationRow[] }).notifications)) {
    return (raw as { notifications: NotificationRow[] }).notifications;
  }
  if (raw && Array.isArray((raw as { items?: NotificationRow[] }).items)) {
    return (raw as { items: NotificationRow[] }).items;
  }
  throw new Error('The notifications service returned an unsupported response.');
}

export function markNotificationRead(notificationId: string) {
  return api.post(`/notifications/${notificationId}/read`);
}

export async function getNotificationPreferences(
  userId: string,
): Promise<Array<{ channel: string; enabled: boolean }>> {
  const raw = await api.get<
    Array<{ channel: string; enabled: boolean }> | { preferences?: Array<{ channel: string; enabled: boolean }> }
  >(`/notifications/${userId}/preferences`);
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray((raw as { preferences?: unknown[] }).preferences)) {
    return (raw as { preferences: Array<{ channel: string; enabled: boolean }> }).preferences;
  }
  throw new Error('The notification preferences service returned an unsupported response.');
}

export function setNotificationPreference(userId: string, channel: 'in_app' | 'email' | 'sms' | 'push', enabled: boolean) {
  return api.put(`/notifications/${userId}/preferences`, { channel, enabled });
}

/** Aliases imported by SettingsScreen.tsx */
export const getPreferences = getNotificationPreferences;
export const updatePreferences = setNotificationPreference;

/** Alias used by NotificationsScreen */
export const fetchNotifications = listNotifications;

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const rows = await listNotifications(userId, 100);
  await Promise.all(
    rows.filter((n) => !n.readAt && n.read !== true).map((n) => markNotificationRead(n.id)),
  );
}

export function deleteNotification(notificationId: string) {
  return api.delete<void>(`/notifications/${notificationId}`);
}

export function deleteAllNotifications(userId: string) {
  return api.delete<{ ok?: boolean; deleted?: number }>(`/notifications/${userId}/all`);
}

/** Register Capacitor / Expo / FCM push token for this user */
export function registerPushToken(
  userId: string,
  body: {
    token: string;
    platform?: string;
    channel?: 'default' | 'security' | 'transactions';
    deviceId?: string;
  },
) {
  return api.post(`/notifications/${userId}/push-token`, body);
}

export function unregisterPushToken(userId: string, token?: string) {
  return api.delete(`/users/${userId}/device-tokens`, token ? { token } : {});
}
