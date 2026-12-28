import { DEFAULT_DAEMON_PORT, LOCAL_HOST } from './daemon.constants';

/** On this computer, unless it is a tunnel to another one. */
export const isLocalUrl = (url: string): boolean =>
  URL.canParse(url) && LOCAL_HOST.test(new URL(url).host);

/** Of a typed address: only its host is needed. */
export function toDaemonUrl(address: string): string | undefined {
  const typed = address.trim().replace(/^https?:\/\//i, '');
  if (!typed || typed.includes('://')) return undefined;
  if (!URL.canParse(`https://${typed}`)) return undefined;
  const { hostname } = new URL(`https://${typed}`);
  const port = /:(\d+)$/.exec(typed.split('/')[0])?.[1] ?? DEFAULT_DAEMON_PORT;
  return `https://${hostname}:${port}/api`;
}

/** Without what every address has. */
export function toAddress(url: string): string {
  const { hostname, port } = new URL(url);
  // A URL leaves out 443, which is not the default here.
  return `${hostname}:${port || 443}`;
}
