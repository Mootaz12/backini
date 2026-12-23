import { join } from 'node:path';
import { app, BrowserWindow, nativeTheme } from 'electron';
import { DaemonEvent } from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import { DAEMON_EVENT_CHANNEL } from '../bridge/bridge.constants';
import { registerBridgeHandlers } from './bridge.handlers';
import { watchDaemon } from './daemon.events';
import { FailureAlerts } from './failure-alerts';
import { ALERTS_FILE } from './failure-alerts.constants';
import { notify } from './notifications';

const ICON = join(__dirname, '..', 'assets', 'icon.png');

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1080,
    height: 720,
    minWidth: 560,
    minHeight: 480,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#10161d' : '#f2f5f8',
    title: 'Backup Manager',
    icon: ICON,
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, 'preload.js') },
  });
  void window.loadFile(join(__dirname, 'renderer', 'index.html'));
}

function showWindow(): void {
  const [window] = BrowserWindow.getAllWindows();
  if (!window) return createWindow();
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

void app.whenReady().then(() => {
  const daemon = new DaemonClient(process.env.DAEMON_URL);
  registerBridgeHandlers(daemon);
  const alerts = new FailureAlerts(
    daemon,
    join(app.getPath('userData'), ALERTS_FILE),
    (alert) => notify(alert, ICON, showWindow),
  );
  // Also sent on connecting: what failed meanwhile is then reported.
  watchDaemon(daemon.eventsUrl, (event) => {
    if (event === DaemonEvent.Backups) void alerts.check();
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send(DAEMON_EVENT_CHANNEL, event);
    }
  });
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
