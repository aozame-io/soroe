/**
 * The device seen from another side: the angle, and the CSS that shows it. This turns a flat picture in
 * space. It says nothing about the colors that a real screen shifts at an angle.
 */
import type { Size } from './viewportSize';

/** Degrees. `x` tips the device: more than 0 faces up. `y` turns it: more than 0 faces right. */
export type Angle = { x: number; y: number };

export const FRONT: Angle = { x: 0, y: 0 };

/** Beyond this hardly anything of the screen is seen. */
export const MAX_ANGLE = 75;

/** Where one looks from. */
export const ANGLES = {
  front: FRONT,
  left: { x: 0, y: 40 },
  right: { x: 0, y: -40 },
  above: { x: -40, y: 0 },
  below: { x: 40, y: 0 },
  corner: { x: -20, y: 35 },
} satisfies Record<string, Angle>;

export type AngleId = keyof typeof ANGLES;

export const isFront = ({ x, y }: Angle): boolean => x === 0 && y === 0;

/** The named angle, if it is one. */
export function angleId({ x, y }: Angle): AngleId | undefined {
  const ids: AngleId[] = ['front', 'left', 'right', 'above', 'below', 'corner'];
  return ids.find((id) => ANGLES[id].x === x && ANGLES[id].y === y);
}

// `+ 0` turns -0 into 0
const within = (n: number): number => Math.round(Math.min(MAX_ANGLE, Math.max(-MAX_ANGLE, n))) + 0;

/** The angle after the front was pulled by so many degrees to the right and down. */
export const pulled = ({ x, y }: Angle, right: number, down: number): Angle => ({
  x: within(x - down),
  y: within(y + right),
});

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * The transform for a device of this size and depth. The near side of a thing in perspective gets larger
 * than the thing, so all is made smaller until it stays inside its own place on the canvas.
 */
export function tilt({ w, h }: Size, depth: number, { x, y }: Angle): string {
  const far = 3 * Math.max(w, h);
  const [sinX, cosX, sinY, cosY] = [
    Math.sin(radians(x)),
    Math.cos(radians(x)),
    Math.sin(radians(y)),
    Math.cos(radians(y)),
  ];
  let over = 1;
  for (const px of [-w / 2, w / 2]) {
    for (const py of [-h / 2, h / 2]) {
      for (const pz of [0, -depth]) {
        const z = pz * cosY - px * sinY;
        const near = far / (far - (py * sinX + z * cosX));
        const right = Math.abs(px * cosY + pz * sinY) * near;
        const down = Math.abs(py * cosX - z * sinX) * near;
        over = Math.max(over, right / (w / 2), down / (h / 2));
      }
    }
  }
  return `scale(${1 / over}) perspective(${far}px) rotateX(${x}deg) rotateY(${y}deg)`;
}
