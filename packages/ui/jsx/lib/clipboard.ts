/** Putting text and pictures on the clipboard, without anything to see: what `useCopy` stands on. */
import { readPicture } from './cropPicture';

/** Why nothing was copied. Each has its own words, with what to do next. */
export type CopyError = 'denied' | 'unsupported' | 'failed';

/** A picture: a file, an address the page may read, or what makes the file when it is copied. */
export type CopyImage = Blob | string | (() => Blob | Promise<Blob>);

/** A text, or what makes it when it is copied. */
export type CopyText = string | (() => string);

/** What is copied. With both, the place it is pasted into takes the one it can show. */
export type CopyContent = {
  text?: CopyText | undefined;
  image?: CopyImage | undefined;
};

/** The longest side of a picture that is written anew: an iPhone draws none with more pixels than its square. */
const LONGEST = 4096;

/** The one format that every browser takes for a picture. */
const PNG = 'image/png';

/** The picture as a PNG. One that is a PNG already stays as it is. */
async function pngOf(image: CopyImage): Promise<Blob> {
  const file = typeof image === 'function' ? await image() : image;
  if (typeof file !== 'string' && file.type === PNG) return file;
  const { canvas } = await readPicture(file, LONGEST);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('The picture could not be written.'));
      else resolve(blob);
    }, PNG);
  });
}

/** What a failed copy means for the person. */
export function copyErrorOf(error: unknown): CopyError {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  return name === 'NotSupportedError' ? 'unsupported' : 'failed';
}

const unsupported = (): DOMException =>
  new DOMException('This page cannot write to the clipboard.', 'NotSupportedError');

/**
 * Puts it on the clipboard. To be called from a press: browsers allow it only then. A picture is
 * handed over before it is ready, because Safari no longer counts the press after a wait.
 */
export async function writeClipboard({ text: given, image }: CopyContent): Promise<void> {
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- https でないページには clipboard が無い
  if (typeof navigator.clipboard?.writeText !== 'function') throw unsupported();
  const text = typeof given === 'function' ? given() : given;
  if (image === undefined) {
    await navigator.clipboard.writeText(text ?? '');
    return;
  }
  if (typeof ClipboardItem !== 'function') throw unsupported();
  let broken: { why: unknown } | undefined;
  const picture = (async () => {
    try {
      return await pngOf(image);
    } catch (error) {
      broken = { why: error };
      throw error;
    }
  })();
  // Told below. A browser that refuses at once never looks at the picture
  void Promise.allSettled([picture]);
  try {
    const item = new ClipboardItem({
      ...(text === undefined ? {} : { 'text/plain': new Blob([text], { type: 'text/plain' }) }),
      [PNG]: picture,
    });
    await navigator.clipboard.write([item]);
    // A stand-in for the clipboard in a test may not wait for it
    await picture;
  } catch (error) {
    // Safari says "not allowed" also when the picture could not be made
    throw broken === undefined ? error : broken.why;
  }
}
