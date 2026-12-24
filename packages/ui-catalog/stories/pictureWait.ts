/**
 * How long a story waits for a picture that is written to a file. On a page that is busy, Chrome puts
 * `canvas.toBlob` off for a second, which is as long as `findBy…` and `waitFor` wait by themselves.
 */
export const WRITTEN = { timeout: 5000 };
