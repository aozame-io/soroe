/** The renderer of a project whose config names none: from the dependencies in `package.json`. */
import { join } from 'node:path';

import { isRecord } from '../guards';
import type { RendererName } from '../options/define';

export async function detectRenderer(root: string): Promise<RendererName> {
  const file = Bun.file(join(root, 'package.json'));
  if (!(await file.exists())) return 'vanilla';
  const pkg: unknown = await file.json();
  if (!isRecord(pkg)) return 'vanilla';
  const deps = {
    ...(isRecord(pkg['dependencies']) ? pkg['dependencies'] : {}),
    ...(isRecord(pkg['devDependencies']) ? pkg['devDependencies'] : {}),
  };
  // The first match wins: meta-frameworks often pull in a second one (e.g. preact/compat for React)
  const detected = DETECT.find(([, needs]) => needs.every((dep) => dep in deps));
  return detected?.[0] ?? 'vanilla';
}

const DETECT: [RendererName, string[]][] = [
  ['react', ['react', 'react-dom']],
  ['preact', ['preact']],
  ['vue', ['vue']],
  ['svelte', ['svelte']],
  ['lit', ['lit']],
  ['angular', ['@angular/core']],
  ['hono', ['hono']],
];
