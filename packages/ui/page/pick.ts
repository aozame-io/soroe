import { formatColor } from './color';
import type { Rgba } from './contrast';
import { pickPixel } from './pixel';
import { pointAtColor, type Picked } from './pointer';
import { sayWith, type PageToolOptions } from './say';

export type PickedColor = {
  /** `#rrggbb`, or `#rrggbbaa` for a color that lets through what is behind it. */
  hex: string;
  color: Rgba;
  /** What the element uses it for, when it was read from an element. */
  use?: Picked['use'];
  element?: Element;
};

export type PickOptions = PageToolOptions & {
  /** Calls it off. */
  signal?: AbortSignal | undefined;
};

/**
 * Lets the user take a color: from any pixel where the browser has an eyedropper, and else (Firefox,
 * Safari) from the element they point at. `undefined` when they gave up. Call it from a click.
 */
export async function pickColor({ words, signal }: PickOptions = {}): Promise<
  PickedColor | undefined
> {
  const pixel = await pickPixel(signal);
  if (pixel === 'none' || signal?.aborted === true) return undefined;
  if (pixel !== 'unsupported') return { hex: formatColor(pixel, 'HEX'), color: pixel };
  return new Promise((resolve) => {
    const giveUp = (): void => {
      stop();
      resolve(undefined);
    };
    const stop = pointAtColor((picked, element) => {
      signal?.removeEventListener('abort', giveUp);
      resolve(
        picked === undefined || element === undefined
          ? undefined
          : { hex: formatColor(picked.color, 'HEX'), ...picked, element },
      );
    }, sayWith(words));
    signal?.addEventListener('abort', giveUp, { once: true });
  });
}
