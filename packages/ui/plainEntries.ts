/** What of @soroe/ui is made without a framework, by the file it starts from (seen from `jsx/`). */

/** What `@soroe/ui/frame` is made from: it imports no framework. */
export const FRAME_ENTRY = 'lib/frameChannel.ts';
/** What `@soroe/ui/drag`, `/draw`, `/page` and `/picture` are made from: neither do they. */
export const PLAIN = {
  drag: '../drag/index.ts',
  draw: '../draw/index.ts',
  page: '../page/index.ts',
  picture: '../picture/index.ts',
} as const;
