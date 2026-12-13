import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Local notifications for cooking timers, so a timer still alerts when the phone is locked
 * or the app is in the background. In the foreground the cook screen vibrates and shows its
 * own alert, so the handler below keeps the system banner quiet there.
 */

const CHANNEL_ID = 'cooking-timers';

/** Failures are non-fatal (timers still work in the app), but say why in development. */
function warn(step: string, error: unknown): void {
  if (__DEV__) console.warn(`[timerAlerts] ${step} failed:`, error);
}
let setup: Promise<boolean> | null = null;

async function doSetup(channelName: string): Promise<boolean> {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: false,
      shouldShowList: true,
    }),
  });
  if (Platform.OS === 'android') {
    // Android 13+ only shows the permission prompt once a channel exists. The channel uses the
    // system sound by default; `sound: 'default'` is not a valid value here (it crashes natively).
    try {
      await setNotificationChannelAsync(CHANNEL_ID, {
        name: channelName,
        importance: AndroidImportance.HIGH,
      });
    } catch (e) {
      // Not fatal: Android falls back to its "Miscellaneous" channel.
      warn('channel', e);
    }
  }
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await requestPermissionsAsync();
  return asked.granted;
}

/** Sets up the handler/channel and asks for permission once per app run. Never throws. */
export function ensureTimerAlerts(channelName: string): Promise<boolean> {
  setup ??= doSetup(channelName).catch((e: unknown) => {
    warn('setup', e);
    return false;
  });
  return setup;
}

/** Schedules an alert `seconds` from now. Resolves to its id, or null if alerts are unavailable. */
export async function scheduleTimerAlert(
  seconds: number,
  content: { title: string; body: string; channelName: string },
): Promise<string | null> {
  if (seconds < 1) return null;
  try {
    if (!(await ensureTimerAlerts(content.channelName))) return null;
    return await scheduleNotificationAsync({
      content: { title: content.title, body: content.body, sound: 'default' },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.round(seconds),
        channelId: CHANNEL_ID,
      },
    });
  } catch (e) {
    warn('schedule', e);
    return null;
  }
}

export async function cancelTimerAlert(id: string | null | undefined): Promise<void> {
  if (!id) return;
  try {
    await cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired or never scheduled: nothing to cancel.
  }
}

/** Test hook: forget the cached setup. */
export function __resetTimerAlerts(): void {
  setup = null;
}
