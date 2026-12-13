import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  __resetTimerAlerts,
  cancelTimerAlert,
  ensureTimerAlerts,
  scheduleTimerAlert,
} from '../timerAlerts';

const n = jest.mocked(Notifications);
const content = { title: 'T', body: 'B', channelName: 'Timers' };

beforeEach(() => {
  __resetTimerAlerts();
  jest.clearAllMocks();
  n.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
  n.requestPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
});

it('sets up once and schedules a time-interval alert', async () => {
  const id = await scheduleTimerAlert(90.4, content);
  await scheduleTimerAlert(10, content);
  expect(id).toMatch(/^notif-/);
  expect(n.setNotificationHandler).toHaveBeenCalledTimes(1);
  expect(n.scheduleNotificationAsync).toHaveBeenLastCalledWith(
    expect.objectContaining({ trigger: expect.objectContaining({ seconds: 10 }) }),
  );
  expect(n.scheduleNotificationAsync.mock.calls[0]![0].trigger).toMatchObject({ seconds: 90 });
});

it('keeps foreground banners quiet (the cook screen alerts itself)', async () => {
  await ensureTimerAlerts('Timers');
  const handler = n.setNotificationHandler.mock.calls[0]![0]!;
  await expect(handler.handleNotification({} as never)).resolves.toMatchObject({
    shouldShowBanner: false,
    shouldPlaySound: false,
  });
});

it('creates the Android channel before asking', async () => {
  const original = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  await ensureTimerAlerts('Timers');
  Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
  expect(n.setNotificationChannelAsync).toHaveBeenCalledWith(
    'cooking-timers',
    expect.objectContaining({ name: 'Timers' }),
  );
});

it('still asks for permission when the channel cannot be created (seen in Expo Go)', async () => {
  const original = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  n.setNotificationChannelAsync.mockRejectedValueOnce(new Error('NullPointerException'));
  n.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
  await expect(ensureTimerAlerts('Timers')).resolves.toBe(true);
  Object.defineProperty(Platform, 'OS', { value: original, configurable: true });
  expect(n.requestPermissionsAsync).toHaveBeenCalled();
});

it('asks for permission when not yet granted', async () => {
  n.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
  await expect(ensureTimerAlerts('Timers')).resolves.toBe(true);
  expect(n.requestPermissionsAsync).toHaveBeenCalled();
});

it('returns null when permission is refused or cannot be asked', async () => {
  n.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
  await expect(scheduleTimerAlert(60, content)).resolves.toBeNull();
  expect(n.requestPermissionsAsync).not.toHaveBeenCalled();

  __resetTimerAlerts();
  n.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
  n.requestPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
  await expect(scheduleTimerAlert(60, content)).resolves.toBeNull();
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('never throws: setup or scheduling errors resolve to null', async () => {
  n.getPermissionsAsync.mockRejectedValueOnce(new Error('no module'));
  await expect(scheduleTimerAlert(60, content)).resolves.toBeNull();

  __resetTimerAlerts();
  n.scheduleNotificationAsync.mockRejectedValueOnce(new Error('boom'));
  await expect(scheduleTimerAlert(60, content)).resolves.toBeNull();
});

it('skips sub-second timers', async () => {
  await expect(scheduleTimerAlert(0.4, content)).resolves.toBeNull();
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('cancels by id and ignores missing ids or errors', async () => {
  await cancelTimerAlert(null);
  expect(n.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  await cancelTimerAlert('notif-1');
  expect(n.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');
  n.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('gone'));
  await expect(cancelTimerAlert('notif-2')).resolves.toBeUndefined();
});
