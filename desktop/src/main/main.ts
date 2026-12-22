import { join } from 'node:path';
import { app, BrowserWindow, nativeTheme } from 'electron';
import { DaemonClient } from '@backup-manager/shared/client';
import { registerBridgeHandlers } from './bridge.handlers';

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1080,
    height: 720,
    minWidth: 560,
    minHeight: 480,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#10161d' : '#f2f5f8',
    title: 'Backup Manager',
    icon: join(__dirname, '..', 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, 'preload.js') },
  });
  void window.loadFile(join(__dirname, 'renderer', 'index.html'));
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

void app.whenReady().then(() => {
  registerBridgeHandlers(new DaemonClient(process.env.DAEMON_URL));
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
