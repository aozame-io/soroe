/**
 * The tokens by purpose, and where each is used: the tables of the page "Tokens". A token added to
 * tokens/purpose.css gets a line here, and one in tokenUses.ts (tests/tokens.test.ts compares them).
 */
export const TOKENS = {
  color: {
    '--soroe-bg': 'The lowest ground, and the sidebar',
    '--soroe-surface': 'The surface that holds content: panels, menus, dialogs',
    '--soroe-surface-raised':
      'What lies on a surface: menus, dialogs, cards. A little lighter than the surface in the dark',
    '--soroe-surface-hover': 'Rows and buttons under the pointer, and quiet fills',
    '--soroe-border': 'Between areas, and around boxes',
    '--soroe-text': 'Main text',
    '--soroe-text-muted': 'Secondary text: hints, counts, table headings',
    '--soroe-accent': 'What is selected, on or focused, and links',
    '--soroe-accent-text':
      'Text in the accent color, and the focus line. Darker when the app chose a light color',
    '--soroe-accent-soft': 'Behind what is on, and the ring of a focused field',
    '--soroe-on-accent': 'Text and icons on the accent color',
    '--soroe-accent-lightness':
      "How light the app's own accent is as text. For the components only",
    '--soroe-accent-mark':
      'What shows by the accent color alone: switch, slider, progress. Darker when the app chose a pale color',
    '--soroe-on-accent-mark': 'Text and icons on it',
    '--soroe-accent-mark-lightness': 'How light the two above are made. For the components only',
    '--soroe-danger': 'Failed, broken, or a mistake in a field',
    '--soroe-danger-soft': 'Behind the text of a failure',
    '--soroe-on-danger': 'Text on a button filled with the danger color',
    '--soroe-success': 'Succeeded, done',
    '--soroe-success-soft': 'Behind the text of a success',
    '--soroe-warning': 'Needs a look, or is running',
    '--soroe-warning-soft': 'Behind the text of a warning',
    '--soroe-backdrop': 'The curtain behind a dialog',
  },
  part: {
    '--soroe-preview-bg': 'The canvas behind stories',
    '--soroe-bar-bg': 'The bar of the toolbar and the tabs',
    '--soroe-bar-text': 'Icons and tabs in the bar',
    '--soroe-bar-hover': 'The same under the pointer',
    '--soroe-bar-selected': 'The same when on',
    '--soroe-button-bg': 'Buttons',
    '--soroe-button-border': 'Frame of a button',
    '--soroe-switch-off': 'A switch that is off',
    '--soroe-switch-on': 'A switch that is on',
    '--soroe-switch-knob': 'Knob of a switch',
    '--soroe-input-bg': 'Fields',
    '--soroe-input-border': 'Frame of a field',
    '--soroe-input-text': 'Text in a field',
  },
  code: {
    '--soroe-code-comment': 'Comments',
    '--soroe-code-string': 'Strings',
    '--soroe-code-keyword': 'Keywords',
    '--soroe-code-number': 'Numbers',
    '--soroe-code-tag': 'Tags',
    '--soroe-code-attr': 'Attributes and properties',
  },
  text: {
    '--soroe-text-s': 'Labels, counts, code. No text is smaller',
    '--soroe-text-m': 'Plain text',
    '--soroe-text-l': 'Headings of dialogs and sections',
    '--soroe-text-xl': 'Headings of pages',
    '--soroe-text-2xl': 'Title of a docs page',
  },
  weight: {
    '--soroe-weight-normal': 'Main text',
    '--soroe-weight-medium': 'Tabs, names, what is selected',
    '--soroe-weight-bold': 'Headings, also of tables',
  },
  font: {
    '--soroe-font':
      'All but code. Latin letters are in Geist, Japanese and Chinese in a font of the device',
    '--soroe-font-mono': 'Code, values, file names. Latin letters are in Geist Mono',
  },
  space: {
    '--soroe-space-2xs': 'Between things set close together, such as toolbar buttons',
    '--soroe-space-xs': 'Inside small things: badges, menu rows',
    '--soroe-space-s': 'Between an icon and its label',
    '--soroe-space-m': 'Between components. When in doubt, this one',
    '--soroe-space-l': 'Left and right in rows and table cells',
    '--soroe-space-xl': 'Inside boxes and dialogs',
    '--soroe-space-2xl': 'Around an empty state, between sections',
    '--soroe-space-3xl': 'Around a page',
  },
  icon: {
    '--soroe-icon-stroke': 'Width of the lines, on a grid of 16×16. It grows with the icon',
    '--soroe-icon-tone':
      'How strongly closed shapes are filled, from 0 to 1. 0.2 makes two-tone icons',
    '--soroe-icon-solid':
      '1 makes the icons solid: filled, with a heavier line. 0 keeps the line icons',
    '--soroe-icon-cap': 'Ends of the lines: round, or square for sharp icons',
    '--soroe-icon-join': 'Corners of the lines: round, or miter for sharp icons',
    '--soroe-icon-s': 'In a button with a label',
    '--soroe-icon-m': 'Alone, or in a row',
    '--soroe-icon-l': 'In a large component',
  },
  control: {
    '--soroe-control-s': 'Height of components in a row',
    '--soroe-control-m': 'Height of buttons, fields and rows',
    '--soroe-control-l': 'Height of toolbar buttons',
    '--soroe-control-xl': 'Height of buttons and fields with `size="l"`',
  },
  safe: {
    '--soroe-safe-top':
      'What a phone covers at the top: the notch. Zero unless the page has `viewport-fit=cover`',
    '--soroe-safe-bottom': 'At the bottom: the bar to swipe home',
    '--soroe-safe-start': 'At the side where a line starts, with the phone on its side',
    '--soroe-safe-end': 'At the side where a line ends',
  },
  radius: {
    '--soroe-radius-s': 'Buttons and rows',
    '--soroe-radius-m': 'Boxes, menus, dialogs',
    '--soroe-radius-input': 'Fields',
    '--soroe-radius-full': 'Round ends and dots',
  },
  shadow: {
    '--soroe-shadow-s': 'Knob of a switch',
    '--soroe-shadow-m': 'What floats above the page, such as menus',
  },
  layer: {
    '--soroe-layer-raised': 'Above what is beside it, such as a sticky table heading',
    '--soroe-layer-sticky': 'Bars above the content, and edges to drag',
    '--soroe-layer-menu': 'Menus',
    '--soroe-layer-popup': 'Menus opened from a row, above other menus',
  },
  motion: {
    '--soroe-motion-fast': 'Hover, switches, small turns',
    '--soroe-motion-slow': 'What appears or moves',
    '--soroe-motion-loop': 'What repeats while something runs (one round)',
    '--soroe-motion-wait': 'How long loading may take before anything says so',
  },
} as const satisfies Record<string, Record<`--soroe-${string}`, string>>;

export type TokenGroup = keyof typeof TOKENS;
export type TokenName = { [G in TokenGroup]: keyof (typeof TOKENS)[G] }[TokenGroup];
