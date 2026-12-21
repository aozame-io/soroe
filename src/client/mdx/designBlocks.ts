/**
 * Style-guide doc blocks, as in Storybook: ColorPalette / ColorItem, IconGallery / IconItem,
 * Typeset, and the Unstyled / Wrapper containers. They only lay out what they are given, so they
 * need no story (they also work on a page without `<Meta of>`).
 */
import { append, block } from './jsx-runtime';

type Children = { children?: unknown };

function div(className: string, ...children: unknown[]): HTMLElement {
  const node = document.createElement('div');
  if (className !== '') node.className = className;
  for (const child of children) append(node, child);
  return node;
}

/** `string[]` lists colors; an object maps a label to each color. */
export type Colors = string[] | Record<string, string>;

function swatchLabel(label: string, color?: string): HTMLElement {
  const text = div('', label);
  if (color !== undefined) {
    const value = document.createElement('span');
    value.textContent = color;
    text.append(value);
  }
  const node = div('wc-swatch-label', text);
  node.title = label;
  return node;
}

function swatch(color: string): HTMLElement {
  const node = div('wc-swatch');
  node.title = color;
  node.style.setProperty('--wc-swatch', color);
  return node;
}

function specimen(colors: Colors): HTMLElement {
  const entries: [label: string, color: string, value?: string][] = Array.isArray(colors)
    ? colors.map((c) => [c, c])
    : Object.entries(colors).map(([label, c]) => [label, c, c]);
  return div(
    'wc-swatch-specimen',
    div(
      'wc-swatch-colors',
      entries.map(([, color]) => swatch(color)),
    ),
    div(
      'wc-swatch-labels',
      entries.map(([label, , value]) => swatchLabel(label, value)),
    ),
  );
}

/** One row of a `ColorPalette`: title, subtitle and its colors. */
export const ColorItem = block(
  (props: { title?: string; subtitle?: string; colors: Colors }): Node =>
    div(
      'wc-color-item',
      div(
        'wc-color-description',
        div('wc-color-title', props.title),
        div('wc-color-subtitle', props.subtitle),
      ),
      div('wc-swatches', specimen(props.colors)),
    ),
);

/** A color table whose rows are `ColorItem` children. */
export const ColorPalette = block((props: Children): Node =>
  div(
    'docblock-colorpalette sb-unstyled wc-color-palette',
    div('wc-color-heading', div('wc-color-name', 'Name'), div('wc-color-swatches', 'Swatches')),
    props.children,
  ),
);

/** One icon of an `IconGallery`: its children are the icon, `name` the caption. */
export const IconItem = block((props: Children & { name: string }): Node =>
  div('wc-icon-item', div('wc-icon-specimen', props.children), div('wc-icon-label', props.name)),
);

/** A grid of `IconItem` children. */
export const IconGallery = block((props: Children): Node =>
  div('docblock-icongallery sb-unstyled wc-icon-gallery', props.children),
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
    'docblock-typeset sb-unstyled wc-typeset',
    props.fontSizes.map((size) => {
      const sample = div('wc-type-sample', text);
      if (props.fontFamily !== undefined) sample.style.fontFamily = props.fontFamily;
      sample.style.fontSize = typeof size === 'number' ? `${String(size)}px` : size;
      if (props.fontWeight !== undefined) sample.style.fontWeight = String(props.fontWeight);
      return div('wc-type-specimen', div('wc-type-label', String(size)), sample);
    }),
  );
});

/** Children without the docs page's typography (Storybook's `sb-unstyled`). */
export const Unstyled = block((props: Children): Node => div('sb-unstyled', props.children));

/** Children in a sans-serif font. */
export const Wrapper = block((props: Children): Node => {
  const node = div('', props.children);
  node.style.fontFamily = 'sans-serif';
  return node;
});
