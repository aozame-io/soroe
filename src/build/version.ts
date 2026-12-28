/** Soroe's own version. In a file of its own: the CLI needs it at once, and `builder` brings the whole bundler. */
import { object } from '#vendor/valibot.js';

import { readBody } from '../model/read';
import { shownText } from '../model/text';
import { PACKAGE_JSON } from '../ownPaths';

const Package = object({ version: shownText('SoroeVersion', { max: 100 }) });

const pkg = await readBody(Package, Bun.file(PACKAGE_JSON));
export const VERSION: string = pkg?.version ?? '0.0.0';
