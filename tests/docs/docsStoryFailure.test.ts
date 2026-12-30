/** A story of a docs page whose setup or render fails. */
import { expect, spyOn, test } from 'bun:test';

import type { CsfModule } from '../../src/story/run/compose';
import { renderDocs } from '../../src/ui/preview/docs';
import { cleanups, index, page, vanilla } from '../support/docsPage';

async function docs(mod: CsfModule): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.append(container);
  const entry = { ...page, id: 'comp-button--docs', importPath: './Button.stories.ts' };
  cleanups.push(
    await renderDocs({
      mod,
      entry: { ...entry, title: 'Comp/Button' },
      index,
      preview: {},
      renderer: vanilla,
      globals: {},
      container,
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
    }),
  );
  return container;
}
test('a story that fails is cleaned up, and the next one still renders', async () => {
  const log: string[] = [];
  const errors = spyOn(console, 'error').mockImplementation(() => undefined);
  const mod: CsfModule = {
    default: {
      title: 'Comp/Button',
      component: 'my-button',
      beforeEach: ({ name }: { name: string }) => {
        log.push(`set up ${name}`);
        return () => {
          log.push(`undo ${name}`);
          if (name === 'Small') throw new Error('undo failed');
        };
      },
    },
    Primary: {
      beforeEach: () => {
        throw new Error('no setup');
      },
    },
    Small: {
      render: () => {
        throw new Error('no render');
      },
    },
  };
  const el = await docs(mod);
  expect([...el.querySelectorAll('.soroe-docs-error')].map((e) => e.textContent)).toEqual([
    'no setup',
    'no render',
  ]);
  expect(log).toEqual(['set up Primary', 'undo Primary', 'set up Small', 'undo Small']);
  expect(errors).toHaveBeenCalled();
  errors.mockRestore();
});
