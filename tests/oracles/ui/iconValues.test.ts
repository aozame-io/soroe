/**
 * An icon that was chosen in the picker of Soroe UI is kept as text and drawn later, on the screens of
 * others too. Whatever that text is, it draws one of the icons or nothing.
 *
 *   StarIcon, solid          → the drawings of the star, all variables of the style
 *   ConstructorIcon          → nothing: it is no icon, though every object has a `constructor`
 *   StarIcon, wavy           → the star, and no variable: the style of the theme
 *
 * The expected answers come from the list of the icons and of the styles in the docs.
 *
 * Not covered: a color, which the browser reads.
 */
import { expect } from 'bun:test';

import { constantFrom, oneof, record, string } from 'fast-check';

import { listIcons } from '../../../packages/icons/list';
import { iconStyleVars, type IconStyle } from '../../../packages/ui/jsx/lib/iconList';
import { drawnBy, loadDrawings } from '../../../packages/ui/jsx/lib/iconLoad';
import { oracle } from '../oracle';

const drawings = await loadDrawings();
const icons = await listIcons();
const listed = new Map(icons.map((icon) => [icon.name, icon]));
const STYLES = ['line', 'solid', 'duotone', 'sharp', 'thin', 'bold'];
/** What every object has, as the names of icons and as styles. */
const INHERITED = Object.getOwnPropertyNames(Object.prototype);

oracle<{ name: string; style: string }>({
  law: 'For every kept text, the name draws its icon or nothing, and the style is one of the six or none',
  authority: 'docs/ui/components/icon-picker.md ("Drawing the chosen icon", "Styles")',
  inputs: record({
    name: oneof(
      constantFrom(...listed.keys()),
      constantFrom(...INHERITED).map((name) => `${name}Icon`),
      string().map((text) => `${text}Icon`),
    ),
    style: oneof(constantFrom(...STYLES), constantFrom(...INHERITED), string()),
  }),
  edges: [
    { name: 'StarIcon', style: 'solid' },
    { name: 'ConstructorIcon', style: 'line' },
    { name: 'ToStringIcon', style: 'toString' },
    { name: '__proto__Icon', style: '__proto__' },
    { name: 'NopeIcon', style: 'wavy' },
    { name: 'Icon', style: '' },
  ],
  check: ({ name, style }) => {
    // `starIcon` is found, too: the case of the first letter says nothing
    const icon = listed.get(`${name.charAt(0).toUpperCase()}${name.slice(1)}`);
    const { line, filled } = drawnBy(drawings, name);
    expect(line).toBe(icon?.d ?? '');
    expect(filled ?? line).toBe(icon?.solid ?? '');
    const vars = iconStyleVars(style as IconStyle);
    expect(Object.keys(vars)).toHaveLength(STYLES.includes(style) ? 5 : 0);
    return Promise.resolve();
  },
});
