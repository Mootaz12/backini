import { describe, expect, it } from '@jest/globals';
import { formatFingerprint, toAddress, toDaemonUrl } from '../index';

describe('toDaemonUrl', () => {
  it.each([
    ['192.168.1.20:4310', 'https://192.168.1.20:4310/api'],
    [' localhost ', 'https://localhost:4310/api'],
    ['nas.test:443', 'https://nas.test:443/api'],
    ['[::1]', 'https://[::1]:4310/api'],
    ['http://127.0.0.1:5310/api/', 'https://127.0.0.1:5310/api'],
    ['', undefined],
    ['ftp://nas.test', undefined],
    ['https://', undefined],
  ])('reads "%s"', (address, url) => {
    expect(toDaemonUrl(address)).toBe(url);
  });
});

it.each(['nas.test:443', '127.0.0.1:4310', '[::1]:80'])(
  'shows %s as it was typed',
  (address) => {
    expect(toAddress(toDaemonUrl(address)!)).toBe(address);
  },
);

it('groups a fingerprint', () => {
  expect(formatFingerprint('a1b29f3c')).toBe('A1B2 9F3C');
});
