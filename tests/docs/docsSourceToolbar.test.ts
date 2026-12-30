/** `<Source>` of a story, `dark`, `<Canvas withToolbar>` and the fenced code of MDX pages (happy-dom). */
import { describe, expect, test } from 'bun:test';

import type { CsfModule } from '../../src/story/run/compose';
import { Fragment, jsx, jsxs } from '../../src/ui/mdx/jsx-runtime';
import { Canvas, Controls, Meta, Source } from '../../src/ui/preview/mdx/blocks';
import { csf, mdx } from '../support/docsPage';
import { flush } from '../support/dom';

const pageOf = (mod: CsfModule, children: () => unknown[]): Promise<HTMLElement> =>
  mdx(() => jsxs(Fragment, { children: [jsx(Meta, { of: mod }), ...children()] }), { mod });

const codes = (out: HTMLElement): (string | null)[] =>
  [...out.querySelectorAll('.soroe-docs-code-block code')].map((el) => el.textContent);

describe('<Source>', () => {
  test('of a story: the same code as under its <Canvas>', async () => {
    const mod = csf();
    const out = await pageOf(mod, () => [jsx(Source, { of: mod['Primary'] }), jsx(Source, {})]);
    expect(codes(out)).toEqual([
      '<my-button label="P"></my-button>',
      '<my-button label="P"></my-button>',
    ]);
  });

  test('parameters.docs.source applies, and the props win over it', async () => {
    const source = { code: 'from parameters', language: 'html', dark: true };
    const mod = csf({ docs: { source } });
    const transform = (code: string): string => code.toUpperCase();
    const out = await pageOf(mod, () => [
      jsx(Source, { of: mod['Primary'] }),
      jsx(Source, { of: mod['Primary'], transform, language: 'txt', dark: false }),
      jsx(Source, { code: '  as given', format: false, dark: true }),
      jsx(Source, { code: '  dedented' }),
    ]);
    expect(codes(out)).toEqual(['from parameters', 'FROM PARAMETERS', '  as given', 'dedented']);
    const blocks = [...out.querySelectorAll<HTMLElement>('.soroe-docs-code-block')];
    expect(blocks.map((el) => el.dataset['soroeTheme'])).toEqual([
      'dark',
      'light',
      'dark',
      undefined,
    ]);
    const classes = blocks.map((el) => el.querySelector('code')?.className);
    expect(classes).toEqual(['language-html', 'language-txt', 'language-tsx', 'language-tsx']);
  });

  test('follows the args changed in <Controls>', async () => {
    const mod: CsfModule = {
      default: {
        title: 'Comp/Button',
        component: 'my-button',
        argTypes: { label: { control: 'text' } },
      },
      Primary: { args: { label: 'P' } },
    };
    const out = await pageOf(mod, () => [jsx(Source, { of: mod['Primary'] }), jsx(Controls, {})]);
    const input = out.querySelector<HTMLInputElement>('input[type=text]');
    if (input === null) throw new Error('no control');
    input.value = 'Q';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    expect(codes(out)).toEqual(['<my-button label="Q"></my-button>']);
  });
});

describe('<Canvas withToolbar>', () => {
  const bars = (out: HTMLElement): HTMLElement[] => [
    ...out.querySelectorAll<HTMLElement>('[role=toolbar]'),
  ];

  test('off by default, on with the prop or parameters.docs.canvas.withToolbar', async () => {
    const mod = csf();
    const plain = await pageOf(mod, () => [jsx(Canvas, { of: mod['Primary'] })]);
    expect(bars(plain)).toHaveLength(0);
    const on = csf({ docs: { canvas: { withToolbar: true } } });
    const out = await pageOf(on, () => [
      jsx(Canvas, { of: on['Primary'] }),
      jsx(Canvas, { of: on['Small'], withToolbar: false }),
    ]);
    expect(bars(out)).toHaveLength(1);
  });

  test('zooms the story and links to it alone', async () => {
    const mod = csf();
    const out = await pageOf(mod, () => [jsx(Canvas, { of: mod['Primary'], withToolbar: true })]);
    const [bar] = bars(out);
    const story = out.querySelector<HTMLElement>('.docs-story');
    const press = (name: string): void => {
      bar?.querySelector<HTMLElement>(`button[aria-label="${name}"]`)?.click();
    };
    press('Zoom in');
    expect(story?.style.getPropertyValue('zoom')).toBe('1.25');
    press('Zoom out');
    press('Zoom out');
    expect(story?.style.getPropertyValue('zoom')).toBe('0.8');
    press('Reset zoom');
    expect(story?.style.getPropertyValue('zoom')).toBe('');
    const link = bar?.querySelector('a');
    expect(link?.getAttribute('href')).toBe('iframe.html?viewMode=story&id=comp-button--primary');
    expect(link?.getAttribute('aria-label')).toBe('Open canvas in new tab');
    expect(link?.target).toBe('_blank');
  });
});

describe('"Reload story" of <Canvas withToolbar>', () => {
  const reload = (out: HTMLElement): void => {
    out.querySelector<HTMLElement>('button[aria-label="Reload story"]')?.click();
  };

  test('renders the story from the start', async () => {
    let renders = 0;
    const mod: CsfModule = {
      default: { title: 'Comp/Button' },
      Primary: {
        render: () => {
          renders += 1;
          const button = document.createElement('button');
          button.textContent = 'fresh';
          return button;
        },
      },
    };
    const out = await pageOf(mod, () => [jsx(Canvas, { of: mod['Primary'], withToolbar: true })]);
    const shown = (): Element | null => out.querySelector('.docs-story button');
    const first = shown();
    if (first !== null) first.textContent = 'touched';
    expect(renders).toBe(1);
    reload(out);
    await flush();
    expect(renders).toBe(2);
    expect(shown()?.textContent).toBe('fresh');
    expect(shown()).not.toBe(first);
  });

  test('a story in an iframe loads its page again', async () => {
    const mod = csf({ docs: { story: { inline: false } } });
    const out = await pageOf(mod, () => [jsx(Canvas, { of: mod['Primary'], withToolbar: true })]);
    const frame = out.querySelector('iframe');
    let reloads = 0;
    Object.defineProperty(frame, 'contentWindow', {
      value: {
        location: {
          reload: () => {
            reloads += 1;
          },
        },
      },
    });
    reload(out);
    expect(reloads).toBe(1);
  });
});

describe('fenced code of an MDX page', () => {
  const fence = (className: string | undefined, text: string): unknown =>
    jsx('pre', { children: jsx('code', { className, children: text }) });

  test('with a language: highlighted, with a button that copies it', async () => {
    const out = await pageOf(csf(), () => [fence('language-ts', 'const a = 1;\n')]);
    const block = out.querySelector('.soroe-docs-code-block');
    expect(block?.querySelector('pre > code')?.textContent).toBe('const a = 1;');
    expect(block?.querySelectorAll('code > span').length).toBeGreaterThan(0);
    expect(block?.querySelector('button')?.textContent).toBe('Copy code');
  });

  test('without a language, or inside a story, it stays as written', async () => {
    const mod: CsfModule = {
      default: { title: 'Comp/Button' },
      Primary: {
        render: () => {
          const pre = document.createElement('pre');
          pre.innerHTML = '<code class="language-ts">const b = 2;</code>';
          return pre;
        },
      },
    };
    const out = await pageOf(mod, () => [
      fence(undefined, 'plain\n'),
      jsx(Canvas, { of: mod['Primary'] }),
    ]);
    expect(out.querySelectorAll('.soroe-docs-code-block')).toHaveLength(0);
    expect(out.querySelectorAll('code > span')).toHaveLength(0);
    expect(out.querySelector('.docs-story code')?.textContent).toBe('const b = 2;');
  });
});
