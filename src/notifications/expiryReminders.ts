// Expiry reminders — local notifications for card expiry, ID/passport, document renewals.
// Purely local; no server involvement.

import * as Notifications from 'expo-notifications';
import type { VaultItem } from '@/src/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function requestPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const { status: newStatus } = await Notifications.requestPermissionsAsync();
  return newStatus === 'granted';
}

// Parses MM/YY or MM/YYYY from a string
function parseExpiry(value: string): Date | null {
  const m = value.match(/^(\d{1,2})\s*[/\-]\s*(\d{2,4})$/);
  if (!m) return null;
  const month = parseInt(m[1]!, 10) - 1;
  let year = parseInt(m[2]!, 10);
  if (year < 100) year += 2000;
  // Expiry is end of the given month
  return new Date(year, month + 1, 0);
}

export interface ExpiryItem {
  itemId: string;
  title: string;
  expiryDate: Date;
  daysUntil: number;
}

export function findExpiringItems(items: VaultItem[], warningDays = 30): ExpiryItem[] {
  const now = new Date();
  const results: ExpiryItem[] = [];

  for (const item of items) {
    if (item.deletedAt) continue;
    for (const field of item.fields) {
      const labelLow = field.label.toLowerCase();
      if (!['expiry', 'expiration', 'valid until', 'expires', 'exp'].some((k) => labelLow.includes(k))) continue;
      const date = parseExpiry(field.value);
      if (!date) continue;
      const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (diff <= warningDays) {
        results.push({ itemId: item.id, title: item.title, expiryDate: date, daysUntil: diff });
      }
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}

const NOTIF_ID_PREFIX = 'vault_expiry_';

export async function scheduleExpiryNotifications(items: VaultItem[]): Promise<void> {
  const ok = await requestPermission();
  if (!ok) return;

  // Cancel previous expiry notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.startsWith(NOTIF_ID_PREFIX)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }

  const expiring = findExpiringItems(items, 60);
  for (const item of expiring) {
    if (item.daysUntil < 0) continue; // Already expired — skip (could add a different notification type)
    const trigger = new Date(item.expiryDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    if (trigger < new Date()) continue;

    await Notifications.scheduleNotificationAsync({
      identifier: `${NOTIF_ID_PREFIX}${item.itemId}`,
      content: {
        title: 'Expiry reminder',
        body: `${item.title} expires ${item.daysUntil <= 0 ? 'today' : `in ${item.daysUntil} days`}`,
        data: { itemId: item.itemId },
      },
      trigger: { date: trigger, type: Notifications.SchedulableTriggerInputTypes?.DATE ?? 'date' },
    });
  }
}
