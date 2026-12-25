/**
 * Finds the Figma frames that story files name (text only: nothing is run), and asks Figma's REST
 * API for them as SVG: one request per Figma file, then one download per frame. The token goes to
 * api.figma.com only, in a header; no message names it.
 */
import { figmaTarget, frameFile, type FigmaTarget } from '../addons/design/shared';
import { isRecord } from '../guards';

/** A Figma address as it is written in a source file, up to the quote or space that ends it. */
const FIGMA_URL = /https:\/\/(?:[\w-]+\.)?figma\.com\/[^\s'"`<>\\)]+/gu;

export type Frame = { fileKey: string; nodeId: string; file: string };

function toFrame(target: FigmaTarget | undefined): Frame | undefined {
  if (target?.nodeId === undefined) return undefined;
  const file = frameFile(target);
  return file === undefined ? undefined : { fileKey: target.fileKey, nodeId: target.nodeId, file };
}

/**
 * The frames (addresses with `node-id`) written in the sources, each once, in a stable order.
 * An address that a story builds while it runs is not found: write it out in the story file.
 */
export function framesIn(sources: string[]): Frame[] {
  const found = new Map<string, Frame>();
  sources.forEach((source) => {
    [...source.matchAll(FIGMA_URL)].forEach(([url]) => {
      // `&amp;` is how a query is written in MDX or HTML
      const frame = toFrame(figmaTarget(url.replaceAll('&amp;', '&')));
      if (frame !== undefined) found.set(frame.file, frame);
    });
  });
  return [...found.values()].toSorted((a, b) => (a.file < b.file ? -1 : 1));
}

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export type Pulled = {
  /** `Frame.file` → the SVG. */
  svgs: Map<string, string>;
  /** One line per frame or Figma file that could not be read. */
  problems: string[];
};

const API = 'https://api.figma.com/v1/images/';
const WAIT_MS = 60_000;

/** What Figma's answer means for the person who runs the command. */
function refusal(status: number, retryAfter: string | null): string {
  if (status === 403) return 'the token is invalid, expired, or may not read this file (403)';
  if (status === 404) return 'no such file, or the token cannot see it (404)';
  if (status === 429) {
    const wait = retryAfter === null ? '' : `: try again in ${retryAfter} s`;
    return `Figma's rate limit is reached (429)${wait}`;
  }
  return `Figma answered ${String(status)}`;
}

/**
 * An SVG is served from the catalog's own address, where a script in it would run when someone opens
 * the file itself. Figma writes none, so one that has any is not saved.
 */
export function isPlainSvg(text: string): boolean {
  return (
    /^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/u.test(text) &&
    !/<script|<foreignObject|\son\w+\s*=|javascript:/iu.test(text)
  );
}

async function imageUrls(
  fileKey: string,
  frames: Frame[],
  token: string,
  fetcher: Fetch,
): Promise<Record<string, unknown>> {
  const query = new URLSearchParams({ ids: frames.map((f) => f.nodeId).join(','), format: 'svg' });
  const res = await fetcher(`${API}${fileKey}?${query.toString()}`, {
    headers: { 'X-Figma-Token': token },
    signal: AbortSignal.timeout(WAIT_MS),
  });
  if (!res.ok) throw new Error(refusal(res.status, res.headers.get('retry-after')));
  const body: unknown = await res.json();
  return isRecord(body) && isRecord(body['images']) ? body['images'] : {};
}

async function download(url: unknown, fetcher: Fetch): Promise<string> {
  if (typeof url !== 'string' || !url.startsWith('https://'))
    throw new Error('Figma could not render it (is the node-id of a frame of this file?)');
  // The address is signed by Figma: the token is not sent along
  const res = await fetcher(url, { signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`the download answered ${String(res.status)}`);
  const svg = await res.text();
  if (!isPlainSvg(svg)) throw new Error('the answer is not a plain SVG, so it is not saved');
  return svg;
}

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export async function pullFrames(frames: Frame[], token: string, fetcher: Fetch): Promise<Pulled> {
  const svgs = new Map<string, string>();
  const problems: string[] = [];
  const byFile = Map.groupBy(frames, (frame) => frame.fileKey);
  await Promise.all(
    [...byFile].map(async ([fileKey, ofFile]) => {
      let urls: Record<string, unknown>;
      try {
        urls = await imageUrls(fileKey, ofFile, token, fetcher);
      } catch (error) {
        problems.push(`Figma file ${fileKey}: ${reason(error)}`);
        return;
      }
      await Promise.all(
        ofFile.map(async (frame) => {
          try {
            svgs.set(frame.file, await download(urls[frame.nodeId], fetcher));
          } catch (error) {
            problems.push(`${fileKey} node ${frame.nodeId}: ${reason(error)}`);
          }
        }),
      );
    }),
  );
  return { svgs, problems: problems.toSorted() };
}
