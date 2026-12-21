import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

// <fixture>-x20 next to a fixture: hard-linked copy with its own src/, scaled by lib/scale-apps.ts.
import { $ } from 'bun';

const B = join(import.meta.dir, '..');

export async function scaledCopy(src: string, big: string): Promise<void> {
  if (existsSync(big)) return;
  await $`cp -al ${src} ${big}`;
  for (const p of [
    'src',
    'node_modules/.cache',
    'node_modules/.vite',
    'catalog-static',
    'sb-static',
  ])
    rmSync(join(big, p), { recursive: true, force: true });
  cpSync(join(src, 'src'), join(big, 'src'), { recursive: true });
  await $`bun ${join(B, 'lib/scale-apps.ts')} ${big} 20`.quiet();
}
