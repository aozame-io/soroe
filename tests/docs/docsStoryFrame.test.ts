/** `parameters.docs.story` (`inline`, `height`) and the same props of `<Story>` / `<Canvas>`. */
import { describe, expect, test } from 'bun:test';

import type { CsfModule } from '../../src/story/run/compose';
import { Fragment, jsx, jsxs } from '../../src/ui/mdx/jsx-runtime';
import { Canvas, Meta, Story } from '../../src/ui/preview/mdx/blocks';
import { csf, mdx } from '../support/docsPage';

/** The page's stories, from `<Story>`s and `<Canvas>`es with these props. */
async function stories(
  mod: CsfModule,
  blocks: [typeof Story | typeof Canvas, Record<string, unknown>][],
): Promise<HTMLElement[]> {
  const out = await mdx(
    () =>
      jsxs(Fragment, {
        children: [
          jsx(Meta, { of: mod }),
          ...blocks.map(([block, props]) => jsx(block, { of: mod['Primary'], ...props })),
        ],
      }),
    { mod },
  );
  return [...out.querySelectorAll<HTMLElement>('.soroe-docs-mount')];
}

const frameOf = (mount: HTMLElement | undefined) => mount?.querySelector('iframe') ?? undefined;

describe('docs.story', () => {
  test('inline (the default): rendered on the page, height is a minimum', async () => {
    const [plain, tall] = await stories(csf(), [
      [Story, {}],
      [Story, { height: 240 }],
    ]);
    expect(frameOf(plain)).toBeUndefined();
    expect(plain?.querySelector('my-button')).not.toBeNull();
    expect(plain?.style.minHeight).toBe('');
    expect(tall?.querySelector('my-button')).not.toBeNull();
    expect(tall?.style.minHeight).toBe('240px');
    expect(tall?.style.overflow).toBe('auto');
  });

  test('inline: false puts the story in an iframe, 100px high by default', async () => {
    const [byDefault] = await stories(csf({ docs: { story: { inline: false } } }), [[Canvas, {}]]);
    const frame = frameOf(byDefault);
    expect(frame?.getAttribute('src')).toBe('iframe.html?viewMode=story&id=comp-button--primary');
    expect(frame?.title).toBe('Primary');
    expect(byDefault?.style.height).toBe('100px');
    // Not rendered on the page as well
    expect(byDefault?.querySelector('my-button')).toBeNull();

    const [legacy] = await stories(csf({ docs: { story: { inline: false, iframeHeight: 300 } } }), [
      [Story, {}],
    ]);
    expect(legacy?.style.height).toBe('300px');
  });

  test('props win over the parameters', async () => {
    const mod = csf({ docs: { story: { inline: false, height: '20rem' } } });
    const [parameters, inline, canvas] = await stories(mod, [
      [Story, {}],
      [Story, { inline: true }],
      [Canvas, { story: { height: '50vh' } }],
    ]);
    expect(parameters?.style.height).toBe('20rem');
    expect(frameOf(inline)).toBeUndefined();
    expect(inline?.style.minHeight).toBe('20rem');
    expect(frameOf(canvas)).toBeDefined();
    expect(canvas?.style.height).toBe('50vh');
  });
});
