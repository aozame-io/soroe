/**
 * Style-guide doc blocks, as in Storybook: ColorPalette / ColorItem, IconGallery / IconItem,
 * Typeset, and the Unstyled / Wrapper containers. They only lay out what they are given, so they
 * need no story (they also work on a page without `<Meta of>`).
 */
import { t } from '../i18n';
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
  const node = div('soroe-swatch-label', text);
  node.title = label;
  return node;
}

function swatch(color: string): HTMLElement {
  const node = div('soroe-swatch');
  node.title = color;
  node.style.setProperty('--soroe-swatch', color);
  return node;
}

function specimen(colors: Colors): HTMLElement {
  const entries: [label: string, color: string, value?: string][] = Array.isArray(colors)
    ? colors.map((c) => [c, c])
    : Object.entries(colors).map(([label, c]) => [label, c, c]);
  return div(
    'soroe-swatch-specimen',
    div(
      'soroe-swatch-colors',
      entries.map(([, color]) => swatch(color)),
    ),
    div(
      'soroe-swatch-labels',
      entries.map(([label, , value]) => swatchLabel(label, value)),
    ),
  );
}

/** One row of a `ColorPalette`: title, subtitle and its colors. */
export const ColorItem = block(
  (props: { title?: string; subtitle?: string; colors: Colors }): Node =>
    div(
      'soroe-color-item',
      div(
        'soroe-color-description',
        div('soroe-color-title', props.title),
        div('soroe-color-subtitle', props.subtitle),
      ),
      div('soroe-swatches', specimen(props.colors)),
    ),
);

/** A color table whose rows are `ColorItem` children. */
export const ColorPalette = block((props: Children): Node =>
  div(
    'docblock-colorpalette sb-unstyled soroe-color-palette',
    div(
      'soroe-color-heading',
      div('soroe-color-name', t('Name')),
      div('soroe-color-swatches', t('Swatches')),
    ),
    props.children,
  ),
);

/** One icon of an `IconGallery`: its children are the icon, `name` the caption. */
export const IconItem = block((props: Children & { name: string }): Node =>
  div(
    'soroe-icon-item',
    div('soroe-icon-specimen', props.children),
    div('soroe-icon-label', props.name),
  ),
);

/** A grid of `IconItem` children. */
export const IconGallery = block((props: Children): Node =>
  div('docblock-icongallery sb-unstyled soroe-icon-gallery', props.children),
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
    'docblock-typeset sb-unstyled soroe-typeset',
    props.fontSizes.map((size) => {
      const sample = div('soroe-type-sample', text);
      if (props.fontFamily !== undefined) sample.style.fontFamily = props.fontFamily;
      sample.style.fontSize = typeof size === 'number' ? `${String(size)}px` : size;
      if (props.fontWeight !== undefined) sample.style.fontWeight = String(props.fontWeight);
      return div('soroe-type-specimen', div('soroe-type-label', String(size)), sample);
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
