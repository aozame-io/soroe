/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { type Device, type DeviceId, devices } from '../../src/devices';
import { type DeviceKind, deviceKind, deviceShape, deviceSize, slab } from '../../src/deviceShape';
import { type Angle, type AngleId, ANGLES, FRONT, isFront, tilt } from '../../src/deviceTilt';
import { cx } from '../../src/dom';
import { DeviceArt } from '../deviceArt';
import { TurnPad } from '../turnPad';
import { useWords } from './context';

import s from './deviceFrame.module.css';

/** A device that is not in the list. */
export type OwnDevice = {
  /** Its screen in CSS pixels, upright for a phone or a tablet. */
  width: number;
  height: number;
  /** What it is drawn as. Left out, the size decides. */
  kind?: DeviceKind;
  name?: string;
};

export type DeviceFrameProps = {
  /**
   * The id of a device in the list, such as `iphone18pro`, `pixel11` or `macbookair13`; or the size of
   * its screen, for one that is not in it. `devices` has them all with their names.
   */
  device: DeviceId | OwnDevice;
  /**
   * What is on the screen. A picture, a video or an `<iframe>` fills it; anything else has the size
   * of the real screen to lay itself out in, and gets smaller with the device.
   */
  children: ReactNode;
  /** A phone or a tablet on its side. */
  landscape?: boolean;
  /**
   * How wide the whole device is drawn, in pixels. Left out, it is as large as its screen says. It is
   * never wider than its place on the page.
   */
  width?: number;
  /** The color of the screen where nothing is on it, and of the strip beside the camera of a phone. */
  background?: string;
  /**
   * The side it is seen from: `left`, `right`, `above`, `below` or `corner`, or degrees up to 75. `x` tips
   * it, more than 0 faces up; `y` turns it, more than 0 faces right.
   */
  angle?: AngleId | Angle;
  /**
   * Lets the user turn it, by dragging or with the arrow keys: called with the new `angle`. While it is
   * given, a press on the device turns it, and does not reach what is on the screen.
   */
  onAngle?: (angle: Angle) => void;
  /** For its place on the page. */
  className?: string | undefined;
};

const ownKind = ({ width, height, kind, name }: OwnDevice): DeviceKind =>
  kind ?? deviceKind({ w: width, h: height }, { name });

const known = (id: DeviceId): Device => {
  const device = devices.find((one) => one.id === id);
  if (device === undefined) throw new Error(`DeviceFrame: no device "${id}" in the list`);
  return device;
};

/** React does not know our own properties. */
const vars = (values: Record<string, string>): ComponentProps<'div'>['style'] => values;

const px = (n: number): string => `${String(n)}px`;

/**
 * A phone, a tablet, a laptop or a monitor drawn around a picture or a part of your app, as large as
 * the real screen or smaller. It can be seen from another side, and turned by the user.
 */
export function DeviceFrame({
  device,
  children,
  landscape = false,
  width,
  background = 'var(--soroe-surface)',
  angle: seenFrom = FRONT,
  onAngle,
  className,
}: DeviceFrameProps) {
  const words = useWords();
  const own: OwnDevice = typeof device === 'string' ? known(device) : device;
  const kind = ownKind(own);
  const canLie = landscape && kind !== 'laptop' && kind !== 'monitor';
  const sides = [own.width, own.height];
  const shape = deviceShape(
    kind,
    canLie ? { w: Math.max(...sides), h: Math.min(...sides) } : { w: own.width, h: own.height },
  );
  const { screen, insets, corners } = shape;
  const { w, h } = deviceSize(shape);
  const angle = typeof seenFrom === 'string' ? ANGLES[seenFrom] : seenFrom;
  const isUpright = isFront(angle);
  return (
    <div
      className={cx(s['device-frame'], className)}
      style={{ width: px(width ?? w), aspectRatio: `${String(w)} / ${String(h)}` }}
    >
      {/* Drawn as large as the device is, then made as wide as its place by the style sheet */}
      <div className={s['fit']} style={vars({ width: px(w), height: px(h), '--device-w': px(w) })}>
        {/* Upright there is no transform at all: it would blur the text a little */}
        <div
          className={s['turn']}
          style={isUpright ? {} : { transform: tilt({ w, h }, slab(shape).depth, angle) }}
        >
          <DeviceArt shape={shape} background={background} tilted={!isUpright} />
          <div
            className={s['screen']}
            style={{
              top: px(insets.top),
              left: px(insets.left),
              width: px(screen.w),
              height: px(screen.h),
              borderRadius: corners.map(px).join(' '),
              background,
            }}
          >
            {children}
          </div>
        </div>
      </div>
      {onAngle === undefined ? null : (
        <TurnPad
          angle={angle}
          onAngle={onAngle}
          label={words.turnDevice(own.name)}
          angleText={words.deviceAngle(angle.x, angle.y)}
          title={words.turnDeviceHow}
          className={s['pad']}
        />
      )}
    </div>
  );
}
