export const DEFAULT_DAEMON_PORT = 4310;
export const DEFAULT_DAEMON_URL = `https://127.0.0.1:${DEFAULT_DAEMON_PORT}/api`;

/** Listening there, only this computer can connect. */
export const LOOPBACK_ADDRESSES = ['127.0.0.1', 'localhost', '::1'];

/** The loopback names, with any port. */
export const LOCAL_HOST = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i;
