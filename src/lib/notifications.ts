import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Appointment } from '@/api';
import { getCached, setCached } from './storage';
import { VISIT_LABEL, fmtTime } from './format';

// Appointment reminders are scheduled on the phone itself (24 h and 1 h before each upcoming appointment).
// They are rebuilt from the server's list every time the appointments are loaded, so a cancelled or
// rescheduled appointment never leaves a stale reminder behind.
const KEY = 'carevaa_reminders';
const CHANNEL = 'appointments';
const web = Platform.OS === 'web';

if (!web) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Appointment reminders',
      // eslint-disable-next-line import/namespace -- exported via export * (eslint cannot follow it)
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#D9466F',
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function remindersAllowed(ask = false) {
  if (web) return false;
  try {
    await ensureChannel();
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    if (!ask || !cur.canAskAgain) return false;
    const next = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
    return next.granted;
  } catch {
    return false;
  }
}

export async function clearReminders() {
  if (web) return;
  const ids = (await getCached<string[]>(KEY)) || [];
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  await setCached(KEY, []);
}

export async function syncReminders(upcoming: Appointment[]) {
  if (web || !(await remindersAllowed(false))) return;
  await clearReminders();
  const now = Date.now();
  const ids: string[] = [];
  for (const a of upcoming) {
    if (!['Waiting', 'Confirmed'].includes(a.status)) continue;
    const at = new Date(a.scheduledAt).getTime();
    if (!at || at < now) continue;
    const who = a.provider || 'your Carevaa professional';
    const kind = a.consultationType ? VISIT_LABEL[a.consultationType] : 'appointment';
    for (const [before, label] of [[24 * 3600e3, 'tomorrow'], [3600e3, 'in 1 hour']] as const) {
      const when = at - before;
      if (when < now + 60e3) continue;
      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: `Appointment ${label}`,
            body: `${kind} with ${who} at ${fmtTime(a.scheduledAt)} · Token ${a.code}`,
            data: { url: `/appointment/${a.id}` },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(when), channelId: CHANNEL },
        });
        ids.push(id);
      } catch { /* exact alarms can be refused – skip */ }
    }
  }
  await setCached(KEY, ids);
}
