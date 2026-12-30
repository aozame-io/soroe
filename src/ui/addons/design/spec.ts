/** Reads `parameters.design` without trusting its shape. DOM-free. */
import { isRecord, stringOr } from '../../../shared/guards';

type DesignType = 'figma' | 'figspec' | 'iframe' | 'image' | 'link';
export type DesignSpec = {
  type: DesignType;
  url: string;
  name?: string | undefined;
  /**
   * `figspec` only: a Figma personal access token. It ends up in the built catalog's JavaScript,
   * so use a read-only token for a catalog that only trusted people can open.
   */
  accessToken?: string | undefined;
};

const TYPES: readonly DesignType[] = ['figma', 'figspec', 'iframe', 'image', 'link'];

function toSpec(v: unknown): DesignSpec | undefined {
  if (!isRecord(v)) return undefined;
  const url = stringOr(v['url']);
  const type = TYPES.find((t) => t === v['type']) ?? 'iframe';
  if (url === undefined || !/^(?:https?:|\/|\.)/u.test(url)) return undefined;
  const accessToken = type === 'figspec' ? stringOr(v['accessToken']) : undefined;
  return {
    type,
    url,
    name: stringOr(v['name']),
    ...(accessToken === undefined ? {} : { accessToken }),
  };
}

export function designsOf(parameters: Record<string, unknown>): DesignSpec[] {
  const raw: unknown = parameters['design'];
  if (isRecord(raw) && raw['disable'] === true) return [];
  const list: unknown[] = Array.isArray(raw) ? raw : [raw];
  return list.flatMap((v) => {
    const spec = toSpec(v);
    return spec === undefined ? [] : [spec];
  });
}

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
