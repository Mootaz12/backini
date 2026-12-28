import { join } from 'node:path';
import { app, BrowserWindow, nativeTheme } from 'electron';
import { DaemonEvent } from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import {
  CONNECTION_CHANGED_CHANNEL,
  DAEMON_EVENT_CHANNEL,
} from '../bridge/bridge.constants';
import { registerBridgeHandlers } from './bridge.handlers';
import { Connection } from './connection';
import { CONNECTION_FILE } from './connection.constants';
import { watchDaemon } from './daemon.events';
import { BackupAlerts } from './backup-alerts';
import { ALERTS_FILE } from './backup-alerts.constants';
import { notify } from './notifications';
import { limitPages } from './page.limits';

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
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      devTools: !app.isPackaged,
    },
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

function sendToPages(channel: string, ...args: unknown[]): void {
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send(channel, ...args);
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

void app.whenReady().then(() => {
  limitPages();
  const connection = new Connection(
    join(app.getPath('userData'), CONNECTION_FILE),
    () => {
      sendToPages(CONNECTION_CHANGED_CHANNEL);
      watchAgain();
    },
  );
  const daemon = new DaemonClient(() => connection.get());
  registerBridgeHandlers(daemon, connection);
  const alerts = new BackupAlerts(
    daemon,
    () => connection.daemonFingerprint,
    join(app.getPath('userData'), ALERTS_FILE),
    (alert) => notify(alert, ICON, showWindow),
  );
  const getStream = () =>
    connection.isJoined
      ? { url: daemon.eventsUrl, fetch: connection.get().fetch }
      : undefined;
  // Also sent on connecting: what happened meanwhile is then reported.
  const watchAgain = watchDaemon(getStream, (event) => {
    if (event === DaemonEvent.Backups) void alerts.check();
    sendToPages(DAEMON_EVENT_CHANNEL, event);
  });
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
