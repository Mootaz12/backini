import { expect, it } from '@jest/globals';
import { toPrintable } from '../helpers/text.helper';

it('keeps the text, without what a terminal would obey', () => {
  expect(toPrintable('é\n\ta\u001b[2J\u009bb\r')).toBe('é\n\ta[2Jb');
});
