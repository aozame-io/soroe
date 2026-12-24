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
 * The code the person means: the one nearest to the middle. The video is cut to the box it shows in,
 * and what is cut off does not count.
 */
export function aimedAt(
  found: readonly DetectedCode[],
  video: View,
  box: View,
): DetectedCode | undefined {
  const scale = Math.max(box.width / video.width, box.height / video.height);
  const isShown = box.width > 0 && box.height > 0;
  const halfWidth = isShown ? box.width / scale / 2 : Number.POSITIVE_INFINITY;
  const halfHeight = isShown ? box.height / scale / 2 : Number.POSITIVE_INFINITY;
  let nearest: DetectedCode | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const code of found) {
    const points = code.cornerPoints ?? [];
    const mean = (of: (point: Point) => number, none: number): number =>
      points.length === 0 ? none : points.reduce((sum, p) => sum + of(p), 0) / points.length;
    const x = mean((p) => p.x, video.width / 2) - video.width / 2;
    const y = mean((p) => p.y, video.height / 2) - video.height / 2;
    const away = Math.hypot(x, y);
    if (Math.abs(x) <= halfWidth && Math.abs(y) <= halfHeight && away < least) {
      nearest = code;
      least = away;
    }
  }
  return nearest;
}

/** How long a code has to be out of sight before it counts again, in milliseconds. */
const GONE = 2000;

/** Tells a new code from the one that is still in sight. Give it what each look found, and the time. */
export function codeWatch(): (seen: DetectedCode | undefined, now: number) => boolean {
  /** The one that was told last, and when it was seen last. */
  let told: { key: string; at: number } | undefined;
  let before: string | undefined;
  return (seen, now) => {
    const key = seen === undefined ? undefined : `${seen.format} ${seen.rawValue}`;
    const isTwice = key !== undefined && key === before;
    before = key;
    if (seen === undefined || key === undefined) return false;
    if (told?.key === key && now - told.at < GONE) {
      told.at = now;
      return false;
    }
    if (WEAK.has(seen.format) && !isTwice) return false;
    told = { key, at: now };
    return true;
  };
}
