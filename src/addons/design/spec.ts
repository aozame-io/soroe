/** Reads `parameters.design` without trusting its shape. DOM-free. */
import { isRecord, stringOr } from '../../guards';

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

export { figmaImagesRequest, figmaTarget } from './shared';
