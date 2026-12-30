/** Nuxt (without nuxt installed): `X.client.vue` and `X.server.vue` are the component `X`. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buildTable,
  componentName,
  injectIntoSfc,
} from '../../../src/compile/frameworks/nuxt/autoImports';

const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

test('the suffix is not part of the name', () => {
  expect(componentName('/c', '/c/Chart.client.vue')).toBe('Chart');
  expect(componentName('/c', '/c/Chart.server.vue')).toBe('Chart');
  expect(componentName('/c', '/c/base/Icon.global.vue')).toBe('BaseIcon');
  expect(componentName('/c', '/c/form/input.client.vue')).toBe('FormInput');
});

test('of a pair the client one is imported, under a name that is valid code', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-nuxt-client-'));
  made.push(root);
  const files = ['Chart.client.vue', 'Chart.server.vue', 'Clock.client.vue', 'Feed.server.vue'];
  await Promise.all(
    files.map(async (name) =>
      Bun.write(join(root, 'components', name), '<template><p>x</p></template>\n'),
    ),
  );
  const table = await buildTable(root);
  expect(table.get('Chart')?.from).toBe(join(root, 'components/Chart.client.vue'));
  expect(table.get('Clock')?.from).toBe(join(root, 'components/Clock.client.vue'));
  expect(table.get('Feed')?.from).toBe(join(root, 'components/Feed.server.vue'));
  expect([...table.keys()].filter((name) => name.includes('.'))).toEqual([]);

  const page = injectIntoSfc(
    '<template><Chart /><LazyClock /></template>',
    table,
    join(root, 'components/Page.vue'),
  );
  expect(page).toContain(
    `import Chart from ${JSON.stringify(join(root, 'components/Chart.client.vue'))}`,
  );
  expect(page).toContain(
    `import LazyClock from ${JSON.stringify(join(root, 'components/Clock.client.vue'))}`,
  );
});
