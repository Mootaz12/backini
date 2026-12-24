import { Notification } from 'electron';
import type { BackupAlert } from './backup-alerts.types';

/** Collected as garbage, they would ignore the click. */
const shown = new Set<Notification>();

export function notify(
  { title, body, isFailure }: BackupAlert,
  icon: string,
  onClick: () => void,
): void {
  const notification = new Notification({
    title,
    body,
    icon,
    urgency: isFailure ? 'critical' : 'normal',
  });
  shown.add(notification);
  notification.once('close', () => shown.delete(notification));
  notification.once('click', () => {
    shown.delete(notification);
    onClick();
  });
  notification.show();
}
