import { draw, STROKE, type Drawn, type Style, type SvgProps } from '#icon-runtime';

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
   * set for all icons in an element, or else 1.3.
   */
  strokeWidth?: number | string;
  /**
   * The name for screen readers, for an icon that says something by itself. Left out, they skip the
   * icon: the text next to it, or the name of the button it is in, says it all.
   */
  label?: string;
  style?: Style;
};

/** Every icon is one of these. */
export type Icon = (props: IconProps) => Drawn;

/** An icon stands on the line of the text; this puts its middle at the middle of the letters. */
const ALIGN = '-0.125em';

/** A variable in an attribute works like one in CSS, but any CSS of the app wins over it. */
const LINE = 'var(--soroe-icon-stroke, 1.3)';

/**
 * In high contrast (`forced-colors`) an `<svg>` keeps a color of its own, which may be invisible on the
 * background of the system. With this it takes the color of the text there.
 */
const FORCED = 'auto';

const styled = (style: Style | undefined, hasColor: boolean): string | object =>
  typeof style === 'string'
    ? `vertical-align:${ALIGN};${hasColor ? `forced-color-adjust:${FORCED};` : ''}${style}`
    : {
        verticalAlign: ALIGN,
        ...(hasColor ? { forcedColorAdjust: FORCED } : {}),
        // oxlint-disable-next-line typescript/no-misused-spread -- Preact の CSSProperties は Iterable にも見えるが、書かれるのはただのオブジェクト
        ...style,
      };

export function svg(
  d: string,
  { size = '1em', label, strokeWidth = LINE, style, ...props }: IconProps,
): Drawn {
  const name = label ?? props['aria-label'] ?? '';
  const isNamed = name !== '' || props['aria-labelledby'] !== undefined;
  return draw('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    [STROKE.width]: strokeWidth,
    [STROKE.cap]: 'round',
    [STROKE.join]: 'round',
    ...props,
    ...(isNamed
      ? { role: 'img', ...(name === '' ? {} : { 'aria-label': name }) }
      : { 'aria-hidden': 'true' }),
    style: styled(style, props.color !== undefined),
    children: draw('path', { d }),
  });
}
