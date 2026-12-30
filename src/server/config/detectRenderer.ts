/** The renderer of a project whose config names none: from the dependencies in `package.json`. */
import { join } from 'node:path';

import { dependencyNames, readPackageJson } from '../../compile/bundler/packageJson';
import type { RendererName } from '../../shared/options/define';

export async function detectRenderer(root: string): Promise<RendererName> {
  const file = Bun.file(join(root, 'package.json'));
  if (!(await file.exists())) return 'vanilla';
  const pkg = readPackageJson(await file.text());
  // Guessing "no framework" here would only fail later, far from the cause
  if (pkg === undefined)
    throw new Error(`${join(root, 'package.json')} cannot be read: it is not JSON`);
  const deps = dependencyNames(pkg);
  // The first match wins: meta-frameworks often pull in a second one (e.g. preact/compat for React)
  const detected = DETECT.find(([, needs]) => needs.every((dep) => deps.includes(dep)));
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
