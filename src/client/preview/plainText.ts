/** An ANSI colour code: matchers colour their messages for a terminal (jest-dom does so in Chrome too). */
// oxlint-disable-next-line no-control-regex -- the escape character is what to look for
const COLOR = /\u001B\[[\d;]*m/gu;

/** An error message as the page and test reports show it, without colour codes. */
export const plainText = (text: string): string => text.replaceAll(COLOR, '');
