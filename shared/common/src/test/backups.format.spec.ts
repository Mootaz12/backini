import { describe, expect, it } from '@jest/globals';
import { formatDuration, formatSize } from '../backups/backups.format';

describe('formatSize', () => {
  it.each([
    [0, '0 B'],
    [1023, '1023 B'],
    [1536, '1.5 KB'],
    [5 * 1024 ** 3, '5.0 GB'],
  ])('%d is %s', (bytes, text) => expect(formatSize(bytes)).toBe(text));
});

describe('formatDuration', () => {
  it.each([
    [850, '850 ms'],
    [4200, '4.2 s'],
    [59_990, '1 min 0 s'],
    [192_000, '3 min 12 s'],
  ])('%d is %s', (ms, text) => expect(formatDuration(ms)).toBe(text));
});
