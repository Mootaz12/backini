import { app, session } from 'electron';

/** The app only shows its own page, which needs no permission. */
export function limitPages(): void {
  app.on('web-contents-created', (_event, contents) => {
    // As when a file is dropped on the window: it would get the bridge.
    contents.on('will-navigate', (event) => event.preventDefault());
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  });
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler(
    (_contents, _permission, answer) => answer(false),
  );
}
