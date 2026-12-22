// Makes $WORK/fixtures/scale-<N> for each N: the generated catalog + a node_modules that links every
// package of the mantine fixture (Storybook 11.1.0 react-vite, React 19.3.1, satteri for MDX),
// and node_modules/soroe, @soroe/* -> $WC_DIR.
// usage: WC_DIR=<checkout> bun setup.ts 1000 5000 ...   (needs ../lib/setup.ts run once for the mantine fixture)
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { REPO, env, forceLink, linkSoroe, run } from '../lib/common';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-bench-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout (with mise install done)
const src = join(WORK, 'fixtures/mantine/node_modules');
if (!existsSync(src)) {
  console.error('run ../lib/setup.ts first (mantine fixture)');
  process.exit(1);
}

const soroeConfig = `import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Scale',
  renderer: 'react',
  stories: ['stories/**/*.stories.tsx'],
  // docs/*.mdx (soroe only): MDX is its own package since 0.0.1
  addons: ['@soroe/addon-mdx'],
});
`;
const storybookMain = `import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.tsx'],
  addons: [],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  viteFinal: (c) => ({ ...c, resolve: { ...c.resolve, alias: { ...(c.resolve?.alias ?? {}), '@soroe/soroe/test': 'storybook/test' } } }),
};
export default config;
`;

for (const n of process.argv.slice(2)) {
  const dir = join(WORK, `fixtures/scale-${n}`);
  for (const d of ['node_modules', '.storybook', '.soroe'])
    mkdirSync(join(dir, d), { recursive: true });
  // every package (and .bin) of the mantine fixture except soroe itself
  for (const name of readdirSync(src).filter(
    (x) => x !== 'soroe' && x !== '@soroe' && (!x.startsWith('.') || x === '.bin'),
  ))
    forceLink(join(src, name), join(dir, 'node_modules', name));
  forceLink(join(WC_DIR, 'node_modules/satteri'), join(dir, 'node_modules/satteri'));
  linkSoroe(join(dir), WC_DIR);
  const tsconfig = join(src, '../tsconfig.json');
  if (existsSync(tsconfig)) cpSync(tsconfig, join(dir, 'tsconfig.json'));
  writeFileSync(
    join(dir, 'package.json'),
    '{ "name": "fx-scale", "private": true, "type": "module" }\n',
  );
  writeFileSync(join(dir, 'soroe.config.ts'), soroeConfig);
  writeFileSync(join(dir, '.soroe/preview.tsx'), 'export default {};\n');
  writeFileSync(join(dir, '.storybook/main.ts'), storybookMain);
  writeFileSync(join(dir, '.storybook/preview.ts'), 'export default {};\n');
  run(['bun', join(HERE, 'gen.ts'), dir, n]);
}
