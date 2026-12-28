/** Without the control characters, which a terminal would obey. */
export const toPrintable = (text: string): string =>
  text.replace(/[^\P{Cc}\n\t]/gu, '');
