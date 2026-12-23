import { draw, drawAll, STROKE, type Drawn, type Style, type SvgProps } from '#icon-runtime';

export type IconProps = Omit<
  SvgProps,
  | 'children'
  | 'color'
  | 'height'
  | 'size'
  | 'strokeWidth'
  | 'stroke-width'
  | 'style'
  | 'viewBox'
  | 'width'
> & {
  /**
   * The width and the height: pixels, or a CSS length. Left out, the icon is as large as the text
   * around it. Inside a component of `@soroe/ui`, the component decides.
   */
  size?: number | string;
  /** Any CSS color, also `var(--accent)`. Left out, it is that of the text around it. */
  color?: string;
  /**
   * The width of the line on the 16×16 grid. Left out, it is `--soroe-icon-stroke`, which a theme can
   * set for all icons in an element, or else 1.3. For a solid icon it is `--soroe-icon-solid-stroke`,
   * or else 1.6.
   */
  strokeWidth?: number | string;
  /**
   * The name for screen readers, for an icon that says something by itself. Left out, they skip the
   * icon: the text next to it, or the name of the button it is in, says it all.
   */
  label?: string;
  /**
   * How strongly the closed shapes of the icon are filled, from 0 to 1: 0.2 makes it two-tone, 1 fills
   * it. Left out, it is `--soroe-icon-tone`, which a theme can set for all icons in an element, or
   * else 0. A `fill` fills them with that color. The solid icons are always filled.
   */
  tone?: number | string;
  /**
   * Draws the icon filled, as its solid drawing: `<StarIcon solid={isFavorite} />`. Left out, it is
   * `--soroe-icon-solid` (0 or 1), which a theme can set for all icons in an element, or else 0.
   * `false` keeps the line drawing in a solid theme.
   */
  solid?: boolean;
  style?: Style;
};

/** Every icon is one of these. */
export type Icon = (props: IconProps) => Drawn;

/** An icon stands on the line of the text; this puts its middle at the middle of the letters. */
const ALIGN = '-0.125em';

/** A variable in an attribute works like one in CSS, but any CSS of the app wins over it. */
const LINE = 'var(--soroe-icon-stroke, 1.3)';
/** 1 where a theme asks for solid icons, 0 elsewhere. All that changes with it is counted from it. */
const SOLID = 'var(--soroe-icon-solid, 0)';
/** In a solid theme the line is as much heavier as that of a solid icon. */
const THEMED_LINE = `calc(${LINE} + 0.3 * ${SOLID})`;
/** Of an icon with a drawing of its own for solid, one of the two is seen. */
const UNLESS_SOLID = `calc(1 - ${SOLID})`;
/** Solid icons have a stronger line, so that an arrow is as heavy as a filled shape next to it. */
const SOLID_LINE = 'var(--soroe-icon-solid-stroke, 1.6)';
const TONE = 'var(--soroe-icon-tone, 0)';
/** Round ends and corners, or what a theme says: `square` and `miter` make the icons sharp. */
const CAP = 'var(--soroe-icon-cap, round)';
const JOIN = 'var(--soroe-icon-join, round)';

/**
 * In high contrast (`forced-colors`) an `<svg>` keeps a color of its own, which may be invisible on the
 * background of the system. With this it takes the color of the text there.
 */
const FORCED = 'auto';

const SOLID_NAME = '--soroe-icon-solid';

function styled(
  style: Style | undefined,
  hasColor: boolean,
  solid: boolean | undefined,
): string | object {
  // As text: hono would write a number as pixels
  const on = solid === undefined ? undefined : String(Number(solid));
  return typeof style === 'string'
    ? `vertical-align:${ALIGN};${hasColor ? `forced-color-adjust:${FORCED};` : ''}${on === undefined ? '' : `${SOLID_NAME}:${on};`}${style}`
    : {
        verticalAlign: ALIGN,
        ...(hasColor ? { forcedColorAdjust: FORCED } : {}),
        ...(on === undefined ? {} : { [SOLID_NAME]: on }),
        // oxlint-disable-next-line typescript/no-misused-spread -- Preact の CSSProperties は Iterable にも見えるが、書かれるのはただのオブジェクト
        ...style,
      };
}

/**
 * A drawing has its closed shapes first: all up to the last `Z` can be filled, the lines after it
 * never are.
 */
function paths(d: string, fill: unknown, tone: unknown, opacity?: string): Drawn[] {
  const end = d.lastIndexOf('Z') + 1;
  const seen = opacity === undefined ? {} : { opacity };
  return [
    ...(end > 0
      ? [
          draw('path', {
            d: d.slice(0, end),
            fill: fill ?? 'currentColor',
            [STROKE.tone]: tone,
            [STROKE.rule]: 'evenodd',
            ...seen,
          }),
        ]
      : []),
    ...(end < d.length ? [draw('path', { d: d.slice(end), ...seen })] : []),
  ];
}

/**
 * `always` is for the icons that are solid whatever the theme says. `filled` is the drawing that a
 * line icon shows in a solid theme, where it has one that is made to be filled; without it, the line
 * drawing is filled.
 */
export function svg(
  d: string,
  { size = '1em', label, strokeWidth, tone = TONE, fill, solid, style, ...props }: IconProps,
  always = false,
  filled?: string,
): Drawn {
  const all = always
    ? paths(d, fill, 1)
    : [
        ...paths(
          d,
          fill,
          fill === undefined ? `max(${String(tone)}, ${SOLID})` : 1,
          filled === undefined ? undefined : UNLESS_SOLID,
        ),
        ...(filled === undefined ? [] : paths(filled, fill, 1, SOLID)),
      ];
  const name = label ?? props['aria-label'] ?? '';
  const isNamed = name !== '' || props['aria-labelledby'] !== undefined;
  return (all.length > 1 ? drawAll : draw)('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    // A `fill` is for the shapes alone: the lines would close and fill themselves
    fill: 'none',
    stroke: 'currentColor',
    [STROKE.width]: strokeWidth ?? (always ? SOLID_LINE : THEMED_LINE),
    [STROKE.cap]: CAP,
    [STROKE.join]: JOIN,
    ...props,
    ...(isNamed
      ? { role: 'img', ...(name === '' ? {} : { 'aria-label': name }) }
      : { 'aria-hidden': 'true' }),
    style: styled(style, props.color !== undefined, always ? undefined : solid),
    children: all.length > 1 ? all : all[0],
  });
}
