/**
 * `isVisualTest()`: true while `web-catalog test --visual` renders the story (like Chromatic's
 * `isChromatic()`), so a story can swap live data for something stable: a fixed date, no random
 * avatar, a paused video.
 */
export const VISUAL_TEST_FLAG = '__WEB_CATALOG_VISUAL_TEST__';

export function isVisualTest(): boolean {
  return (globalThis as Record<string, unknown>)[VISUAL_TEST_FLAG] === true;
}
