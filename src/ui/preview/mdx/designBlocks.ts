/**
 * Style-guide doc blocks, as in Storybook: ColorPalette / ColorItem, IconGallery / IconItem,
 * Typeset, and the Unstyled / Wrapper containers. They only lay out what they are given, so they
 * need no story (they also work on a page without `<Meta of>`).
 */
import { t } from '../../common/i18n';
import { append, block } from '../../mdx/jsx-runtime';

import s from './designBlocks.module.css';

type Children = { children?: unknown };

function div(className: string | undefined, ...children: unknown[]): HTMLElement {
  const node = document.createElement('div');
  if (className !== undefined) node.className = className;
  children.forEach((child) => {
    append(node, child);
  });
  return node;
}

/** `string[]` lists colors; an object maps a label to each color. */
export type Colors = string[] | Record<string, string>;

function swatchLabel(label: string, color?: string): HTMLElement {
  const text = div(undefined, label);
  if (color !== undefined) {
    const value = document.createElement('span');
    value.textContent = color;
    text.append(value);
  }
  const node = div(s['swatch-label'], text);
  node.title = label;
  return node;
}

function swatch(color: string): HTMLElement {
  const node = div(s['swatch']);
  node.title = color;
  node.style.setProperty('--swatch', color);
  return node;
}

function specimen(colors: Colors): HTMLElement {
  const entries: [label: string, color: string, value?: string][] = Array.isArray(colors)
    ? colors.map((c) => [c, c])
    : Object.entries(colors).map(([label, c]) => [label, c, c]);
  return div(
    s['swatch-specimen'],
    div(
      s['swatch-colors'],
      entries.map(([, color]) => swatch(color)),
    ),
    div(
      s['swatch-labels'],
      entries.map(([label, , value]) => swatchLabel(label, value)),
    ),
  );
}

/** One row of a `ColorPalette`: title, subtitle and its colors. */
export const ColorItem = block(
  (props: { title?: string; subtitle?: string; colors: Colors }): Node =>
    div(
      s['color-item'],
      div(
        s['color-description'],
        div(s['color-title'], props.title),
        div(s['color-subtitle'], props.subtitle),
      ),
      div(s['swatches'], specimen(props.colors)),
    ),
);

/** A color table whose rows are `ColorItem` children. */
export const ColorPalette = block((props: Children): Node =>
  div(
    `docblock-colorpalette sb-unstyled ${s['color-palette']}`,
    div(
      s['color-heading'],
      div(s['color-name'], t('Name')),
      div(s['color-swatches'], t('Swatches')),
    ),
    props.children,
  ),
);

/** One icon of an `IconGallery`: its children are the icon, `name` the caption. */
export const IconItem = block((props: Children & { name: string }): Node =>
  div(s['icon-item'], div(s['icon-specimen'], props.children), div(s['icon-label'], props.name)),
);

/** A grid of `IconItem` children. */
export const IconGallery = block((props: Children): Node =>
  div(`docblock-icongallery sb-unstyled ${s['icon-gallery']}`, props.children),
);

export type TypesetProps = {
  fontFamily?: string;
  /** Numbers are pixels. */
  fontSizes: (string | number)[];
  fontWeight?: number;
  sampleText?: string;
};

/** The same sample text in each of `fontSizes`. */
export const Typeset = block((props: TypesetProps): Node => {
  const text =
    props.sampleText === undefined || props.sampleText === ''
      ? 'Was he a beast if music could move him so?'
      : props.sampleText;
  return div(
    `docblock-typeset sb-unstyled ${s['typeset']}`,
    props.fontSizes.map((size) => {
      const sample = div(s['type-sample'], text);
      if (props.fontFamily !== undefined) sample.style.fontFamily = props.fontFamily;
      sample.style.fontSize = typeof size === 'number' ? `${String(size)}px` : size;
      if (props.fontWeight !== undefined) sample.style.fontWeight = String(props.fontWeight);
      return div(s['type-specimen'], div(s['type-label'], String(size)), sample);
    }),
  );
});

/** Children without the docs page's typography (Storybook's `sb-unstyled`). */
export const Unstyled = block((props: Children): Node => div('sb-unstyled', props.children));

/** Children in a sans-serif font. */
export const Wrapper = block((props: Children): Node => {
  const node = div(undefined, props.children);
  node.style.fontFamily = 'sans-serif';
  return node;
});
