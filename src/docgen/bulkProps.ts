/**
 * Storybook's filter for props a component gets from packages in bulk (DOM attributes, style
 * props): see `finish`.
 */
import type { DocgenProp } from './types';

type Props = Map<string, DocgenProp>;

/** More props than this from one package file or type are left out, as Storybook. */
const BULK = 30;

const isLibrary = (file: string): boolean =>
  file.includes('node_modules') || file.endsWith('.d.ts');

/**
 * Storybook's hideBulkProps: props declared in a package type with more than 30 of them (DOM
 * attributes, style props) are left out, unless that type is the props type itself (`direct`).
 * Also drops `source`, `parent` and `tags`, unless `keep` is set.
 */
export function finish(props: Props, direct: string | undefined, keep = false): Props {
  const candidate = (p: DocgenProp): boolean =>
    p.source !== undefined && p.parent !== undefined && p.parent !== direct && isLibrary(p.source);
  const count = new Map<string, number>();
  for (const p of props.values()) {
    if (!candidate(p)) continue;
    for (const key of [p.source ?? '', `\0${p.parent ?? ''}`])
      count.set(key, (count.get(key) ?? 0) + 1);
  }
  const out: Props = new Map();
  for (const [k, p] of props) {
    const { source, parent, tags: _tags, ...prop } = p;
    const bulk =
      candidate(p) &&
      ((count.get(source ?? '') ?? 0) > BULK || (count.get(`\0${parent ?? ''}`) ?? 0) > BULK);
    if (!bulk) out.set(k, keep ? p : prop);
  }
  return out;
}
