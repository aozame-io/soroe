/** Reading QR codes and barcodes from a picture, without anything to see: what `CodeScanner` stands on. */

/** The kinds of code, by the names the browsers have for them (`BarcodeDetector`). */
export type CodeKind =
  | 'aztec'
  | 'codabar'
  | 'code_39'
  | 'code_93'
  | 'code_128'
  | 'data_matrix'
  | 'ean_8'
  | 'ean_13'
  | 'itf'
  | 'pdf417'
  | 'qr_code'
  | 'upc_a'
  | 'upc_e';

/** What was read. Anyone can print a code: check the text before you act on it. */
export type ScannedCode = {
  text: string;
  /** One of `CodeKind`, or `unknown`. Some browsers read a `upc_a` as an `ean_13` that begins with 0. */
  kind: string;
};

type Point = { readonly x: number; readonly y: number };

/** What a `BarcodeDetector` finds. */
export type DetectedCode = {
  readonly rawValue: string;
  readonly format: string;
  readonly cornerPoints?: readonly Point[] | undefined;
};

/** What reads the codes: the `BarcodeDetector` of the browser, or anything with the same call. */
export type CodeDetector = {
  detect: (picture: HTMLVideoElement | ImageBitmap) => Promise<readonly DetectedCode[]>;
};

export type ReadOptions = {
  /** The kinds to look for. Fewer are read faster, and with fewer mistakes. Else QR codes and the barcodes on goods and parcels. */
  kinds?: readonly CodeKind[] | undefined;
  /** Makes a reader for the browsers that have none, such as every one on an iPhone. It is called only there. */
  loadDetector?: ((kinds: CodeKind[]) => CodeDetector | Promise<CodeDetector>) | undefined;
};

const COMMON: readonly CodeKind[] = ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];

/** These carry no check of their own, or a weak one: they count once they are read the same twice. */
const WEAK: ReadonlySet<string> = new Set(['codabar', 'code_39', 'itf']);

type NativeDetector = {
  new (options: { formats: string[] }): CodeDetector;
  getSupportedFormats: () => Promise<string[]>;
};

const nativeDetector = (): NativeDetector | undefined =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 型の宣言にまだ無い、ブラウザーの機能
  (globalThis as { BarcodeDetector?: NativeDetector }).BarcodeDetector;

/** Whether there is anything to read with. It is not certain: a browser may have the reader and no kinds. */
export const canRead = ({ loadDetector }: ReadOptions): boolean =>
  loadDetector !== undefined || nativeDetector() !== undefined;

/** The reader of the browser where it knows all kinds, else the one of the app, else what the browser knows. */
export async function detectorFor(options: ReadOptions): Promise<CodeDetector> {
  const { kinds = COMMON, loadDetector } = options;
  const Native = nativeDetector();
  const known = (await Native?.getSupportedFormats()) ?? [];
  // macOS has no `upc_a` in its list, and reads one as an `ean_13`
  const isKnown = (kind: CodeKind): boolean =>
    known.includes(kind) || (kind === 'upc_a' && known.includes('ean_13'));
  if (loadDetector !== undefined && !kinds.every(isKnown)) return loadDetector([...kinds]);
  const wanted = new Set<string>(kinds.filter(isKnown));
  if (wanted.has('upc_a')) wanted.add('ean_13');
  const formats = known.filter((kind) => wanted.has(kind));
  if (Native === undefined || formats.length === 0) {
    throw new DOMException('This browser reads no codes.', 'NotSupportedError');
  }
  return new Native({ formats });
}

const codeOf = ({ rawValue, format }: DetectedCode): ScannedCode => ({
  text: rawValue,
  kind: format,
});

/**
 * Reads the codes in a picture, such as a file the person chose. None gives an empty list. It throws
 * a `NotSupportedError` where there is no reader, and what the browser says for a file that is no picture.
 */
export async function readCodes(
  picture: Blob | ImageBitmap,
  options: ReadOptions = {},
): Promise<ScannedCode[]> {
  const detector = await detectorFor(options);
  const bitmap = picture instanceof Blob ? await createImageBitmap(picture) : picture;
  try {
    const found = await detector.detect(bitmap);
    return found.map(codeOf);
  } finally {
    // One that the app made is the app's to close
    if (bitmap !== picture) bitmap.close();
  }
}

export type View = { width: number; height: number };

/**
 * The codes that show, the one nearest to the middle first: that is the one the person means. The
 * video is cut to the box it shows in, and what is cut off does not count.
 */
export function inSight(found: readonly DetectedCode[], video: View, box: View): DetectedCode[] {
  const scale = Math.max(box.width / video.width, box.height / video.height);
  const isShown = box.width > 0 && box.height > 0;
  const halfWidth = isShown ? box.width / scale / 2 : Number.POSITIVE_INFINITY;
  const halfHeight = isShown ? box.height / scale / 2 : Number.POSITIVE_INFINITY;
  return found
    .map((code) => {
      const points = code.cornerPoints ?? [];
      const mean = (of: (point: Point) => number, none: number): number =>
        points.length === 0 ? none : points.reduce((sum, p) => sum + of(p), 0) / points.length;
      const x = mean((p) => p.x, video.width / 2) - video.width / 2;
      const y = mean((p) => p.y, video.height / 2) - video.height / 2;
      return { code, x, y };
    })
    .filter(({ x, y }) => Math.abs(x) <= halfWidth && Math.abs(y) <= halfHeight)
    .toSorted((one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y))
    .map(({ code }) => code);
}

/** How long a code has to be out of sight before it counts again, in milliseconds. */
const GONE = 2000;

const keyOf = ({ format, rawValue }: DetectedCode): string => `${format} ${rawValue}`;

/**
 * Tells a new code from those that are still in sight. Give it what each look found, as `inSight`
 * has it, and the time: it gives the first code when that one counts. The others do not count, but
 * they are in sight: a hand that shakes between two codes does not make them new.
 */
export function codeWatch(): (
  seen: readonly DetectedCode[],
  now: number,
) => DetectedCode | undefined {
  /** The ones that were told, and when each was seen last. */
  const told = new Map<string, number>();
  let before: ReadonlySet<string> = new Set();
  return (seen, now) => {
    const keys = new Set(seen.map(keyOf));
    const last = before;
    before = keys;
    for (const [key, at] of told) {
      // A slow look is no absence: one that the last look saw too was never gone
      if (now - at >= GONE && !(keys.has(key) && last.has(key))) told.delete(key);
      else if (keys.has(key)) told.set(key, now);
    }
    const [meant] = seen;
    if (meant === undefined) return undefined;
    const key = keyOf(meant);
    if (told.has(key) || (WEAK.has(meant.format) && !last.has(key))) return undefined;
    told.set(key, now);
    return meant;
  };
}
