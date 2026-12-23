import { Notification } from 'electron';
import type { FailureAlert } from './failure-alerts.types';

/** Collected as garbage, they would ignore the click. */
const shown = new Set<Notification>();

export function notify(
  { title, body }: FailureAlert,
  icon: string,
  onClick: () => void,
): void {
  const notification = new Notification({
    title,
    body,
    icon,
    urgency: 'critical',
  });
  shown.add(notification);
  notification.once('close', () => shown.delete(notification));
  notification.once('click', () => {
    shown.delete(notification);
    onClick();
  });
  notification.show();
}
