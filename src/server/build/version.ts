/** Soroe's own version. In a file of its own: the CLI needs it at once, and `builder` brings the whole bundler. */
import { ownVersion } from '../../compile/bundler/ownVersion';

export const VERSION: string = await ownVersion();
