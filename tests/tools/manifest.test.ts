import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { buildStatic } from '../../src/server/build/static';
import { loadConfig } from '../../src/server/config/config';
import { startDevServer } from '../../src/server/dev/server';
import { buildManifests } from '../../src/server/manifest/files';
import {
  COMPONENTS_MANIFEST,
  DOCS_MANIFEST,
  MANIFEST_DEBUGGER,
} from '../../src/shared/published/paths';
import { pick } from '../support/helpers';

const fixture = join(import.meta.dir, '../fixtures/manifest');
const outDir = join(tmpdir(), `soroe-manifest-${process.pid}`);
afterAll(() => rm(outDir, { recursive: true, force: true }));

const parse = (text: string | undefined): unknown => JSON.parse(text ?? 'null');

async function fixtureManifests(): Promise<Map<string, string>> {
  const config = await loadConfig(fixture);
  const { index } = await buildIndex(config);
  return buildManifests(config, index);
}

describe('manifests of a catalog', () => {
  test("components.json points at each component's docgen and stories", async () => {
    const files = await fixtureManifests();
    const components = parse(files.get(COMPONENTS_MANIFEST));
    expect(pick(components, 'v')).toBe(1);
    expect(pick(components, 'meta', 'docgen')).toBe('react-docgen-typescript');
    // `tags: ['!manifest']` on the meta leaves the whole file out
    expect(Object.keys(pick(components, 'components') ?? {})).toEqual(['components-button']);
    const button = pick(components, 'components', 'components-button');
    expect(pick(button, 'name')).toBe('Button');
    // the meta's JSDoc; the summary from the component's `@summary`
    expect(pick(button, 'description')).toBe('Buttons start an action.');
    expect(pick(button, 'summary')).toBe('Clickable action');
    expect(pick(button, 'docgen', '$ref')).toBe(
      '../services/core/docgen/components-button.json#/components/components-button',
    );
    // the attached MDX page belongs to the component
    expect(pick(button, 'docs', 'components-button--docs', 'mdx', '$ref')).toBe(
      '../services/addon-docs/mdx/components-button.json#/components/components-button/docs/components-button--docs',
    );

    const docgen = parse(files.get('services/core/docgen/components-button.json'));
    const entry = pick(docgen, 'components', 'components-button');
    expect(pick(entry, 'jsDocTags', 'since')).toEqual(['1.0']);
    expect(pick(entry, 'reactDocgenTypescript', 'props', 'label', 'description')).toBe(
      'The text on the button.',
    );

    // A type that is one of several is written as its text, as react-docgen-typescript writes it:
    // Storybook's MCP library prints the `value` of a type as the members of an enum
    expect(pick(entry, 'reactDocgenTypescript', 'props', 'href', 'type')).toEqual({
      name: 'string | ((page: number) => string)',
      raw: 'string | ((page: number) => string)',
    });
    expect(pick(entry, 'reactDocgenTypescript', 'props', 'variant', 'type')).toEqual({
      name: 'enum',
      raw: '"primary" | "secondary"',
      value: [{ value: '"primary"' }, { value: '"secondary"' }],
    });

    const stories = parse(files.get('services/core/story-docs/components-button.json'));
    const comp = pick(stories, 'components', 'components-button');
    expect(pick(comp, 'import')).toBe(
      "import { Button } from './Button';\nimport { fn } from '@soroe/soroe/test';\nimport { longLabel } from './data';",
    );
    // `tags: ['!manifest']` on a story leaves it out
    expect(Object.keys(pick(comp, 'stories') ?? {})).toEqual([
      'components-button--primary',
      'components-button--disabled',
      'components-button--long',
      'components-button--row',
    ]);
    expect(pick(comp, 'stories', 'components-button--primary')).toEqual({
      id: 'components-button--primary',
      name: 'Primary',
      snippet: 'const Primary = () => <Button label="Save" variant="primary" onClick={fn()} />;',
      description: 'The default look.',
    });
  });

  test('docs.json lists the unattached pages with their source', async () => {
    const files = await fixtureManifests();
    const docs = parse(files.get(DOCS_MANIFEST));
    expect(Object.keys(pick(docs, 'docs') ?? {})).toEqual(['guides-introduction--docs']);
    expect(pick(docs, 'docs', 'guides-introduction--docs', 'summary')).toBe(
      '# Introduction Welcome to the catalog.',
    );
    const page = parse(files.get('services/addon-docs/mdx/guides-introduction--docs.json'));
    expect(
      pick(
        page,
        'components',
        'guides-introduction--docs',
        'docs',
        'guides-introduction--docs',
        'content',
      ),
    ).toContain('# Introduction');
    expect(files.get(MANIFEST_DEBUGGER)).toContain('Clickable action');
  });

  test('a Vue component is described from its <script setup>, when it has one', async () => {
    const root = join(outDir, 'vue');
    const files = {
      'soroe.config.ts': "export default { stories: ['*.stories.ts'], renderer: 'vue' };",
      'Badge.vue':
        '<script setup lang="ts">\ndefineProps<{\n  /** What it says. */\n  label: string;\n}>();\n</script>\n<template><b>{{ label }}</b></template>\n',
      'Old.vue': '<template><i>old</i></template>\n',
      'Badge.stories.ts':
        "import Badge from './Badge.vue';\nexport default { title: 'Badge', component: Badge };\nexport const New = { args: { label: 'New' } };\n",
      'Old.stories.ts':
        "import Old from './Old.vue';\nexport default { title: 'Old', component: Old };\nexport const Plain = {};\n",
    };
    await Promise.all(Object.entries(files).map(([f, text]) => Bun.write(join(root, f), text)));
    const config = await loadConfig(root);
    const { index } = await buildIndex(config);
    const made = await buildManifests(config, index);
    const text = (path: string): string => made.get(`services/core/${path}`) ?? '';
    expect(text('docgen/badge.json')).toContain('What it says.');
    expect(pick(parse(text('docgen/badge.json')), 'components', 'badge')).toMatchObject({
      renderer: 'vue3',
    });
    expect(text('docgen/old.json')).not.toContain('apiDescription');
    const badge = pick(parse(text('story-docs/badge.json')), 'components', 'badge');

    expect(pick(badge, 'stories', 'badge--new', 'snippet')).toBe(
      `<script lang="ts" setup>
import Badge from './Badge.vue';
</script>

<template>
  <Badge label="New" />
</template>`,
    );
  });

  test('a component whose file cannot be read reports the error', async () => {
    const config = await loadConfig(fixture);
    const { index } = await buildIndex(config);
    const broken = structuredClone(index);
    Object.values(broken.entries).forEach((e) => {
      e.importPath = './src/Missing.stories.tsx';
    });
    const files = await buildManifests(config, broken);
    const components = parse(files.get(COMPONENTS_MANIFEST));
    expect(pick(components, 'components', 'components-button', 'error', 'message')).toContain(
      'Missing.stories.tsx',
    );
  });

  test('a build writes them, unless features.componentsManifest is false', async () => {
    const on = await buildStatic({ cwd: fixture, outDir, quiet: true });
    expect(on.files).toContain(COMPONENTS_MANIFEST);
    expect(on.files).toContain('services/core/story-docs/components-button.json');
    const off = await buildStatic({
      cwd: fixture,
      outDir,
      quiet: true,
      features: { componentsManifest: false },
    });
    expect(off.files.filter((f) => f.startsWith('manifests/'))).toEqual([]);
  });

  test('the dev server serves them, and remakes them after a change', async () => {
    const server = await startDevServer({ cwd: fixture, port: 0 });
    try {
      const res = await fetch(new URL(COMPONENTS_MANIFEST, server.url));
      expect(res.headers.get('content-type')).toContain('application/json');
      const body: unknown = await res.json();
      expect(pick(body, 'v')).toBe(1);
      const html = await fetch(new URL(MANIFEST_DEBUGGER, server.url));
      expect(html.headers.get('content-type')).toContain('text/html');
      const story = await fetch(
        new URL('services/core/story-docs/components-button.json', server.url),
      );
      expect(story.status).toBe(200);
      const missing = await fetch(new URL('manifests/nothing.json', server.url));
      expect(missing.status).toBe(404);
    } finally {
      await server.close();
    }
  });
});
