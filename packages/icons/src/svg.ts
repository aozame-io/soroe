import { draw, STROKE, type Drawn, type Style, type SvgProps } from '#icon-runtime';

export type IconProps = Omit<
  SvgProps,
  'children' | 'height' | 'size' | 'strokeWidth' | 'stroke-width' | 'style' | 'viewBox' | 'width'
> & {
  /**
   * The width and the height: pixels, or a CSS length. Left out, the icon is as large as the text
   * around it. Inside a component of `@soroe/ui`, the component decides.
   */
  size?: number | string;
  /** The name for screen readers. Left out, they skip the icon: the text next to it says it all. */
  label?: string;
  /** The width of the line on the 16×16 grid. */
  strokeWidth?: number;
  style?: Style;
};

/** Every icon is one of these. */
export type Icon = (props: IconProps) => Drawn;

/** An icon stands on the line of the text; this puts its middle at the middle of the letters. */
const ALIGN = '-0.125em';

const aligned = (style?: Style): string | object =>
  typeof style === 'string'
    ? `vertical-align:${ALIGN};${style}`
    : // oxlint-disable-next-line typescript/no-misused-spread -- Preact の CSSProperties は Iterable にも見えるが、書かれるのはただのオブジェクト
      { verticalAlign: ALIGN, ...style };

export function svg(
  d: string,
  { size = '1em', label, strokeWidth = 1.3, style, ...props }: IconProps,
): Drawn {
  const name = label ?? props['aria-label'];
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
    ...(name === undefined ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': name }),
    ...props,
    style: aligned(style),
    children: draw('path', { d }),
  });
}
