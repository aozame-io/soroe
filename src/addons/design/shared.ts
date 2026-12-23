/** Names and value shapes shared by the two halves of the design addon. */
export const ADDON_ID = 'storybook/design';
export const PARAM_KEY = 'design';

/** Preview → manager: the story is on screen. */
export const READY = `${ADDON_ID}/ready`;
/** Manager → preview: the design to lay over the story, or nothing. Payload: an `Overlay`. */
export const OVERLAY = `${ADDON_ID}/overlay`;

export type Overlay = {
  /** Absolute address of the image. */
  src: string;
  /** Pixels of the image per CSS pixel: 2 for an image exported at 2x. */
  scale: number;
  /** From 0 to 1. */
  opacity: number;
  /** Shows only what differs: the same colors turn black. */
  difference: boolean;
  /** Moves it from the corner of the component, in CSS pixels. */
  x: number;
  y: number;
};

export type FigmaTarget = { fileKey: string; nodeId: string | undefined };

/** File key and node id of a Figma URL (`/file/<key>/…` or `/design/<key>/…`, `?node-id=1-2`). */
export function figmaTarget(url: string): FigmaTarget | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (!/(?:^|\.)figma\.com$/u.test(parsed.hostname)) return undefined;
  // A branch is a file of its own: `/design/<key>/branch/<branch key>/…`
  const { key, branch } =
    /^\/(?:file|design|proto)\/(?<key>[\w-]+)(?:\/branch\/(?<branch>[\w-]+))?/u.exec(
      parsed.pathname,
    )?.groups ?? {};
  const fileKey = branch ?? key;
  if (fileKey === undefined) return undefined;
  const node = parsed.searchParams.get('node-id');
  return { fileKey, nodeId: node === null || node === '' ? undefined : node.replaceAll('-', ':') };
}

/** Figma REST call that renders the node (or the file's first page) as an SVG image URL. */
export function figmaImagesRequest(
  target: FigmaTarget,
  accessToken: string,
): { url: string; headers: Record<string, string> } | undefined {
  if (target.nodeId === undefined) return undefined;
  const q = new URLSearchParams({ ids: target.nodeId, format: 'svg' });
  return {
    url: `https://api.figma.com/v1/images/${target.fileKey}?${q.toString()}`,
    headers: { 'X-Figma-Token': accessToken },
  };
}

/**
 * Frames saved by `soroe figma pull` (src/figma): a folder of a static folder, so a dev server, a
 * build and a published catalog all serve them without a token.
 */
export const FRAMES_DIR = 'soroe-figma';
/** The list of the saved frames, inside `FRAMES_DIR`. */
export const FRAMES_FILE = 'frames.json';

export type SavedFrames = {
  /** By `frameFile()`. */
  frames: Record<string, { /** ISO date of the pull. */ pulledAt: string }>;
};

/** Where the frame of a design is saved, inside `FRAMES_DIR`. Nothing without a node. */
export function frameFile(target: FigmaTarget): string | undefined {
  if (target.nodeId === undefined) return undefined;
  return `${target.fileKey}/${target.nodeId.replaceAll(/[^\w]/gu, '-')}.svg`;
}
