/** Soroe's own version, for whatever is kept on disk and must not outlive an upgrade. */
import { object } from '#vendor/valibot.js';

import { readBody } from '../../shared/model/read';
import { shownText } from '../../shared/model/text';
import { PACKAGE_JSON } from '../../shared/ownPaths';

const Package = object({ version: shownText('SoroeVersion', { max: 100 }) });

export async function ownVersion(): Promise<string> {
  const pkg = await readBody(Package, Bun.file(PACKAGE_JSON));
  return pkg?.version ?? '0.0.0';
}
