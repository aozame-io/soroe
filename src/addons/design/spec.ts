/** Reads `parameters.design` without trusting its shape. DOM-free. */
import { isRecord, stringOr } from '../../guards';

type DesignType = 'figma' | 'iframe' | 'image' | 'link';
export type DesignSpec = { type: DesignType; url: string; name?: string | undefined };

const TYPES: readonly DesignType[] = ['figma', 'iframe', 'image', 'link'];

function toSpec(v: unknown): DesignSpec | undefined {
  if (!isRecord(v)) return undefined;
  const url = stringOr(v['url']);
  const type = TYPES.find((t) => t === v['type']) ?? 'iframe';
  return url === undefined || !/^(?:https?:|\/|\.)/u.test(url)
    ? undefined
    : { type, url, name: stringOr(v['name']) };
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
