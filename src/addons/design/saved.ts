/** The frames that `soroe figma pull` saved into the catalog (src/figma/pull.ts). */
import { isRecord } from '../../guards';
import { figmaTarget, frameFile, FRAMES_DIR, FRAMES_FILE } from './shared';

let list: Promise<Record<string, unknown>> | undefined;

/** Read once, and only when a story names a Figma frame: most catalogs have no such file. */
function savedFrames(): Promise<Record<string, unknown>> {
  list ??= (async () => {
    try {
      const res = await fetch(`./${FRAMES_DIR}/${FRAMES_FILE}`);
      const body: unknown = res.ok ? await res.json() : undefined;
      return isRecord(body) && isRecord(body['frames']) ? body['frames'] : {};
    } catch {
      return {};
    }
  })();
  return list;
}

/** The saved image of the frame a Figma address names, if there is one. */
export async function savedFrame(
  url: string,
): Promise<{ src: string; pulledAt: string } | undefined> {
  const target = figmaTarget(url);
  const file = target === undefined ? undefined : frameFile(target);
  if (file === undefined) return undefined;
  const frames = await savedFrames();
  const entry = frames[file];
  if (!isRecord(entry)) return undefined;
  const pulledAt = typeof entry['pulledAt'] === 'string' ? entry['pulledAt'] : '';
  return { src: `./${FRAMES_DIR}/${file}`, pulledAt };
}

/** For tests: the next question reads the list again. */
export function forgetSavedFrames(): void {
  list = undefined;
}
