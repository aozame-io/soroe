/** The grid of the backgrounds tool, `parameters.htmlLang` and `parameters.docs.lang` (happy-dom). */
import { describe, expect, test } from 'bun:test';

import { Fragment, jsx, jsxs } from '../../src/client/mdx/jsx-runtime';
import { applyDocsGlobals, applyGlobals, setFeatures } from '../../src/client/preview/dom';
import { ArgTypes, Canvas, Description, Meta } from '../../src/client/preview/mdx/blocks';
import type { CsfModule } from '../../src/story/compose';
import { csf, mdx } from '../docsPage';

const gridOn = { backgrounds: { grid: true } };

describe('the grid', () => {
  test("Storybook's defaults: a line every 20px, a stronger one every 5, from the padding on", () => {
    setFeatures({});
    applyGlobals(gridOn, {});
    const { style } = document.body;
    expect(document.body.dataset['soroeGrid']).toBe('');
    expect(style.getPropertyValue('background-size')).toBe(
      '100px 100px, 100px 100px, 20px 20px, 20px 20px',
    );
    expect(style.getPropertyValue('background-position')).toBe(
      '16px 16px, 16px 16px, 16px 16px, 16px 16px',
    );
    const image = style.getPropertyValue('background-image');
    expect(image).toContain('rgba(130, 130, 130, 0.5) 1px');
    expect(image).toContain('90deg, rgba(130, 130, 130, 0.25) 1px');
    expect(style.getPropertyPriority('background-image')).toBe('important');
  });

  test('cellSize, cellAmount, opacity and offsets come from parameters', () => {
    const grid = { cellSize: 8, cellAmount: 4, opacity: 1, offsetX: 3, offsetY: 5 };
    applyGlobals(gridOn, { backgrounds: { grid }, layout: 'fullscreen' });
    const { style } = document.body;
    expect(style.getPropertyValue('background-size')).toBe(
      '32px 32px, 32px 32px, 8px 8px, 8px 8px',
    );
    expect(style.getPropertyValue('background-position')).toStartWith('3px 5px, ');
    expect(style.getPropertyValue('background-image')).toContain('rgba(130, 130, 130, 1) 1px');
  });

  test('turned off, nothing of it stays on the page', () => {
    applyGlobals(gridOn, {});
    applyGlobals({}, {});
    expect(document.body.dataset['soroeGrid']).toBeUndefined();
    expect(document.body.style.getPropertyValue('background-image')).toBe('');
    expect(document.body.style.getPropertyValue('background-size')).toBe('');
  });
});

describe('parameters.htmlLang', () => {
  test('is the lang of the story root, and goes away with the next story', () => {
    const root = document.createElement('div');
    root.id = 'storybook-root';
    document.body.append(root);
    applyGlobals({}, { htmlLang: 'de' });
    expect(root.lang).toBe('de');
    applyGlobals({}, {});
    expect(root.hasAttribute('lang')).toBe(false);
    applyGlobals({}, { htmlLang: 'ja' });
    applyDocsGlobals({});
    expect(root.hasAttribute('lang')).toBe(false);
  });

  test('on a docs page it is the lang of each story', async () => {
    const mod: CsfModule = {
      ...csf(),
      Small: { args: { label: 'S' }, parameters: { htmlLang: 'fr-CH' } },
    };
    const out = await mdx(
      () =>
        jsxs(Fragment, {
          children: [
            jsx(Meta, { of: mod }),
            jsx(Canvas, { of: mod['Primary'] }),
            jsx(Canvas, { of: mod['Small'] }),
          ],
        }),
      { mod },
    );
    const langs = [...out.querySelectorAll('.docs-story')].map((el) => el.getAttribute('lang'));
    expect(langs).toEqual([null, 'fr-CH']);
  });
});

describe('parameters.docs.lang', () => {
  const page = async (docs: Record<string, unknown>): Promise<HTMLElement> => {
    const mod: CsfModule = {
      default: {
        title: 'Comp/Button',
        component: 'my-button',
        parameters: { docs: { description: { component: 'Ein Knopf.' }, ...docs } },
        argTypes: { label: { description: 'Der Text' } },
      },
      Primary: { args: { label: 'P' } },
    };
    return mdx(
      () =>
        jsxs(Fragment, {
          children: [jsx(Meta, { of: mod }), jsx(Description, {}), jsx(ArgTypes, {})],
        }),
      { mod },
    );
  };

  test('marks the descriptions, not the words Soroe adds', async () => {
    const out = await page({ lang: 'de' });
    expect(out.querySelector('[data-part="description"]')?.getAttribute('lang')).toBe('de');
    const cell = [...out.querySelectorAll('td span')].find((el) => el.textContent === 'Der Text');
    expect(cell?.getAttribute('lang')).toBe('de');
    expect(out.querySelector('th')?.getAttribute('lang')).not.toBe('de');
  });

  test('without it nothing is marked', async () => {
    const out = await page({});
    expect(out.querySelector('[data-part="description"]')?.hasAttribute('lang')).toBe(false);
    expect(out.querySelectorAll('td [lang]')).toHaveLength(0);
  });
});
