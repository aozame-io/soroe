/** The Vitest plugin (`@soroe/soroe/vitest`): bin/vitest.js, and the half that reads the config. */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import { soroeTest } from '../../bin/vitest';
import { askBun } from '../../bin/vitestSettings';
import { loadConfig } from '../../src/server/config/config';
import { storyTestFooter, vitestSettings, type SoroeTestOptions } from '../../src/vitest';
import { project, removeProjects } from '../support/styleProject';

const examples = join(import.meta.dir, '../../examples');

afterAll(removeProjects);

describe('vitest plugin', () => {
  test('points test.include at the stories globs and appends the footer to stories files', async () => {
    const root = join(examples, 'react');
    const plugin = soroeTest({
      cwd: root,
      tags: { skip: ['wip'] },
      initialGlobals: { theme: 'dark' },
    });
    expect(
      await plugin.transform('x', join(root, 'src/components/Button.stories.tsx')),
    ).toBeUndefined();
    const { test: settings, optimizeDeps } = await plugin.config({ root: examples });
    // What Vite can't discover in browser mode, because a package imports it
    expect(optimizeDeps.include).toContain('react-dom/client');
    expect(optimizeDeps.include).toContain('@soroe/addon-a11y > axe-core');
    expect(settings.include).toEqual(['react/src/**/*.stories.{ts,tsx}']);
    // Pages that `stories` names, as Storybook's own setup does, are no test files
    expect(settings.exclude.some((glob) => new Bun.Glob(glob).match('src/Intro.mdx'))).toBe(true);
    const out = await plugin.transform(
      'const a = 1;',
      `${join(root, 'src/components/Button.stories.tsx')}?v=1`,
    );
    expect(out?.code).toStartWith('const a = 1;\n');
    expect(out?.code).toContain(`import * as __wcSelf from "./Button.stories.tsx?soroe-exports";`);
    expect(out?.code).toContain('"title":"components/Button"');
    expect(out?.code).toContain('"skip":["wip"]');
    expect(out?.code).toContain('"initialGlobals":{"theme":"dark"}');
    // Addon previews (a11y checks, locale decorators) are part of the preview
    expect(out?.code).toContain('import * as __wcAddon0 from ');
    // The copy the footer imports registers nothing, or browser mode would test every story twice
    expect(
      await plugin.transform('x', join(root, 'src/components/Button.stories.tsx?soroe-exports')),
    ).toBeUndefined();
    expect(await plugin.transform('x', join(root, 'src/components/Button.tsx'))).toBeUndefined();
    expect(await plugin.transform('x', join(root, 'node_modules/x/a.stories.tsx'))).toBeUndefined();
    expect(
      await plugin.transform('x', join(examples, 'vanilla/src/Alert.stories.ts')),
    ).toBeUndefined();
  });

  test('uses the current directory when vite has no root, and works without a preview file', async () => {
    const plugin = soroeTest();
    const { test: settings } = await plugin.config(undefined);
    expect(settings.include.length).toBeGreaterThan(0);
    const config = await loadConfig(join(examples, 'lit'));
    const footer = storyTestFooter(join(config.root, 'src/TagInput.stories.ts'), config);
    expect(footer).toContain('const __wcUser = undefined;');
    expect(footer).toContain('"title":"TagInput"');
  });

  test('Vitest on Node gets the same settings from Bun', async () => {
    const root = join(examples, 'svelte');
    const options = { tags: { skip: ['wip'] } };
    const settings = askBun(root, options);
    expect(settings).toEqual(await vitestSettings(root, options));
    expect(settings.conditions).toContain('browser');
    const broken = await project({ 'soroe.config.ts': "throw new Error('no');" });
    expect(() => askBun(broken, {})).toThrow("cannot read the catalog's config");
  });

  test('an option of the wrong kind is left out, and named', async () => {
    const root = await project({
      'soroe.config.ts': "export default { renderer: 'vanilla', stories: ['*.stories.ts'] };",
      'A.stories.ts': "export default { title: 'A' };\nexport const One = {};\n",
    });
    const wrong = { cwd: 5, a11y: 'no', tags: { skip: ['wip', 7] } } as unknown as SoroeTestOptions;
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const stderr = spyOn(process.stderr, 'write').mockImplementation(() => true);
    try {
      const settings = await vitestSettings(root, wrong);
      expect(Object.values(settings.footers)[0]).toContain('"tags":{"skip":["wip"]}');
      expect(warn.mock.calls.join('\n')).toContain(
        'soroeTest(): cwd was ignored: expected a string, received a number',
      );
      expect(warn.mock.calls.join('\n')).toContain('a11y was ignored');
      expect(warn.mock.calls.join('\n')).toContain('tags.skip[1] was ignored');
      // Vitest on Node tells the same
      expect(askBun(root, wrong)).toEqual(settings);
      expect(stderr.mock.calls.join('\n')).toContain('soroeTest(): cwd was ignored');
    } finally {
      warn.mockRestore();
      stderr.mockRestore();
    }
  });

  test('stories files that are added while Vitest is watching', async () => {
    const root = await project({
      'soroe.config.ts': "export default { renderer: 'vanilla', stories: ['src/*.stories.ts'] };",
      'src/A.stories.ts': "export default { title: 'A' };\nexport const One = {};\n",
    });
    const plugin = soroeTest();
    await plugin.config({ root });
    const added = join(root, 'src/B.stories.ts');
    expect(await plugin.transform('x', added)).toBeUndefined();
    await Bun.write(added, "export default { title: 'B' };\nexport const Two = {};\n");
    const out = await plugin.transform('x', added);
    expect(out?.code).toContain('"title":"B"');
  });
});
