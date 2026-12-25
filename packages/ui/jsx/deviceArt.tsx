/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { type DeviceShape, deviceSize, hasStrip, LAPTOP, MONITOR, slab } from '../src/deviceShape';

/** The colors of the drawn thing, the same in both themes, like those of a picture. */
const BODY = '#1b1d21';
const EDGE = '#7d838d';
const LENS = '#3d4654';
const METAL = '#b9bec7';
const METAL_DARK = '#8b919c';

// In `style`, for the frameworks do not agree on the name of the attribute
const OUTLINE = { stroke: EDGE, strokeWidth: '2px' };

type ArtProps = {
  shape: DeviceShape;
  /** How large it is drawn: 1 is a pixel of the device for a pixel of the page. */
  scale?: number;
  /** The background of what is on the screen, which goes on in the strip above it. */
  background: string;
  /** Seen from another side, so that its edge shows. */
  tilted?: boolean;
};

type Box = { x: number; y: number; w: number; h: number };

/** A box with round corners above and below, given apart. */
const bar = (x: number, y: number, w: number, h: number, above: number, below: number): string =>
  `M${x} ${y + above}q0 ${-above} ${above} ${-above}h${w - 2 * above}q${above} 0 ${above} ${above}` +
  `v${h - above - below}q0 ${below} ${-below} ${below}h${2 * below - w}q${-below} 0 ${-below} ${-below}z`;

/** What is above the screen of a phone. `strip` lies between the body's edge and the screen. */
function Camera({ kind, strip }: { kind: DeviceShape['kind']; strip: Box }) {
  const middle = strip.x + strip.w / 2;
  if (kind === 'punch') return <circle cx={middle} cy={strip.y + strip.h / 2} r={9} fill={BODY} />;
  const w = Math.min(kind === 'island' ? 122 : 170, strip.w * 0.45);
  if (kind === 'island')
    return <rect x={middle - w / 2} y={strip.y + 9} width={w} height={34} rx={17} fill={BODY} />;
  // Starts inside the body, so that no gap shows above it
  return <path d={bar(middle - w / 2, strip.y - 4, w, 34, 0, 18)} fill={BODY} />;
}

/** A phone or a tablet, upright. `w` and `h` are the screen's sides as the device stands. */
function Handheld({ shape, background, w, h }: Omit<ArtProps, 'scale'> & { w: number; h: number }) {
  const { kind, isTurned, insets, corners } = shape;
  const [top, side, bottom] = isTurned
    ? [insets.left, insets.top, insets.right]
    : [insets.top, insets.left, insets.bottom];
  const round = corners[2];
  // The buttons stick out of a phone by 2
  const edge = kind === 'tablet' ? 0 : 2;
  const body = { x: edge, y: 0, w: w + 2 * (side - edge), h: h + top + bottom };
  const border = bottom;
  const strip = { x: side, y: border, w, h: top - border };
  return (
    <>
      {edge === 0 ? null : (
        <g fill={METAL_DARK}>
          <rect x={0} y={body.h * 0.2} width={4} height={body.h * 0.07} rx={1} />
          <rect x={0} y={body.h * 0.29} width={4} height={body.h * 0.07} rx={1} />
          <rect x={w + 2 * side - 4} y={body.h * 0.25} width={4} height={body.h * 0.11} rx={1} />
        </g>
      )}
      <rect
        x={body.x + 1}
        y={1}
        width={body.w - 2}
        height={body.h - 2}
        rx={kind === 'home' ? 52 : round + side}
        fill={BODY}
        style={OUTLINE}
      />
      {hasStrip(kind) ? (
        <>
          {/* Goes on a little under the screen, so that no gap shows between them */}
          <path d={bar(side, border, w, strip.h + 2, round, 0)} fill={background} />
          <Camera kind={kind} strip={strip} />
        </>
      ) : null}
      {kind === 'tablet' ? <circle cx={side + w / 2} cy={top / 2} r={4} fill={LENS} /> : null}
      {kind === 'home' ? (
        <>
          <rect x={side + w / 2 - 30} y={top / 2 - 3} width={60} height={6} rx={3} fill={LENS} />
          <circle cx={side + w / 2} cy={top + h + bottom / 2} r={28} fill="none" style={OUTLINE} />
        </>
      ) : null}
    </>
  );
}

function Laptop({ shape: { screen, insets } }: Pick<ArtProps, 'shape'>) {
  const width = screen.w + insets.left + insets.right;
  const lid = {
    x: insets.left - LAPTOP.side,
    w: screen.w + 2 * LAPTOP.side,
    h: LAPTOP.top + screen.h + LAPTOP.below,
  };
  const notch = width * 0.14;
  return (
    <>
      <rect
        x={lid.x + 1}
        y={1}
        width={lid.w - 2}
        height={lid.h + 8}
        rx={20}
        fill={BODY}
        style={OUTLINE}
      />
      <circle cx={width / 2} cy={LAPTOP.top / 2} r={3} fill={LENS} />
      <path
        d={`M0 ${lid.h}h${width}v8q0 20-36 20H36q-36 0-36-20z`}
        fill={METAL}
        style={{ stroke: METAL_DARK, strokeWidth: '1px' }}
      />
      <path
        d={`M${(width - notch) / 2} ${lid.h}h${notch}q0 10-12 10h${24 - notch}q-12 0-12-10z`}
        fill={METAL_DARK}
      />
    </>
  );
}

function Monitor({ shape: { screen, insets } }: Pick<ArtProps, 'shape'>) {
  const width = screen.w + insets.left + insets.right;
  const bottom = insets.top + screen.h + MONITOR.below;
  const stand = insets.bottom - MONITOR.below;
  const neck = width * 0.16;
  const foot = width * 0.32;
  return (
    <>
      <rect
        x={(width - neck) / 2}
        y={bottom - 4}
        width={neck}
        height={stand - 6}
        fill={METAL_DARK}
      />
      <rect
        x={(width - foot) / 2}
        y={bottom + stand - 14}
        width={foot}
        height={14}
        rx={6}
        fill={METAL}
      />
      <rect x={1} y={1} width={width - 2} height={bottom - 2} rx={14} fill={BODY} style={OUTLINE} />
    </>
  );
}

/** Between the layers of the edge, in pixels on screen: close enough to look solid up to 75°. */
const LAYER = 1;

/** The edge of the device: its outline again and again, each a little further back. */
function Edge({ shape, scale }: { shape: DeviceShape; scale: number }) {
  const { x, w, h, round, depth } = slab(shape);
  const count = Math.max(2, Math.round((depth * scale) / LAYER));
  return Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      style={{
        position: 'absolute',
        top: 0,
        left: `${x * scale}px`,
        width: `${w * scale}px`,
        height: `${h * scale}px`,
        borderRadius: `${round * scale}px`,
        background: i === 0 || i === count - 1 ? EDGE : METAL_DARK,
        transform: `translateZ(${(-(i + 1) * depth * scale) / count}px)`,
      }}
    />
  ));
}

/**
 * The drawing of a device. Its place and its corners come from `deviceShape`: put what is on the screen
 * over it, at the insets. Tilted, it needs `transform-style: preserve-3d` on the elements around it.
 */
export function DeviceArt({ shape, scale = 1, background, tilted = false }: ArtProps) {
  const { kind, screen, isTurned } = shape;
  const { w: width, h: height } = deviceSize(shape);
  const [w, h] = isTurned ? [screen.h, screen.w] : [screen.w, screen.h];
  const drawing = (
    <svg
      width={width * scale}
      height={height * scale}
      // Over the edge also where nothing is sorted by depth, as in a browser that draws without the graphics card
      style={{ display: 'block', position: 'relative' }}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      data-device={kind}
    >
      {kind === 'laptop' ? <Laptop shape={shape} /> : null}
      {kind === 'monitor' ? <Monitor shape={shape} /> : null}
      {kind === 'laptop' || kind === 'monitor' ? null : (
        <g transform={isTurned ? `translate(0 ${height}) rotate(-90)` : undefined}>
          <Handheld shape={shape} background={background} w={w} h={h} />
        </g>
      )}
    </svg>
  );
  return (
    <>
      {tilted ? <Edge shape={shape} scale={scale} /> : null}
      {drawing}
    </>
  );
}
