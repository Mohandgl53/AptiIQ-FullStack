/**
 * Per-user notification category preferences, stored as JSON on the user row
 * (`notificationPreferences`). Every category defaults to true; a category
 * explicitly set to false suppresses notifications of that category in
 * NotificationService.push().
 */
export interface NotificationPreferences {
  /** Test completed / auto-submitted, teacher grade, new submission alerts. */
  testActivity: boolean;
  /** New class tests, study materials, class join events. */
  classUpdates: boolean;
  /** Badge earned and streak achievements. */
  achievements: boolean;
  /** Everything else (general updates). */
  general: boolean;
}

export type NotificationCategory = keyof NotificationPreferences;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  testActivity: true,
  classUpdates: true,
  achievements: true,
  general: true,
};

/** Merges any stored/partial value over the defaults, tolerating junk. */
export function normalizeNotificationPreferences(value: unknown): NotificationPreferences {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    testActivity: raw.testActivity !== false,
    classUpdates: raw.classUpdates !== false,
    achievements: raw.achievements !== false,
    general: raw.general !== false,
  };
}
