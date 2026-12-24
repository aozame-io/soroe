/** The browser's eyedropper, which reads any pixel of the screen (Chrome and Edge on a computer). */
import { toRgba, type Rgba } from './contrast';

type Dropper = new () => {
  open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>;
};

const isDropper = (value: unknown): value is Dropper => typeof value === 'function';

/** The picked color; `'none'` when the user gave up, `'unsupported'` where it does not work. */
export async function pickPixel(signal?: AbortSignal): Promise<Rgba | 'none' | 'unsupported'> {
  const EyeDropper: unknown = Reflect.get(globalThis, 'EyeDropper');
  if (!isDropper(EyeDropper)) return 'unsupported';
  try {
    const { sRGBHex } = await new EyeDropper().open(signal === undefined ? {} : { signal });
    return toRgba(sRGBHex) ?? 'none';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'none' : 'unsupported';
  }
}
