/** Reading a Svelte prop's type: its text, whether it is a snippet or a function, its values. */
import { isArrow } from '../../shared/docgen/source';
import type { DocgenType } from './types';

/** The parts of a type without `null`. */
function partsOf(type: DocgenType): DocgenType[] {
  if (type.name !== 'union') return [type];
  return (type.value ?? []).filter((p): p is DocgenType => 'name' in p && p.name !== 'null');
}

export const isSnippet = (type: DocgenType | undefined): boolean =>
  type !== undefined && partsOf(type).some((p) => /^Snippet(?:<|$)/u.test(p.name));

export const isCallable = (type: DocgenType | undefined): boolean =>
  type !== undefined && partsOf(type).some((p) => p.name === 'Function' || isArrow(p.name));

const textOf = (p: DocgenType): string =>
  p.name === 'Snippet' ? 'Snippet<[]>' : (p.raw ?? p.name);

/** The type as the args table shows it (without `null`, as Storybook). */
export const summaryOf = (type: DocgenType | undefined): string | undefined =>
  type === undefined ? undefined : partsOf(type).map(textOf).join(' | ');

/** The values of a type made of string and number literals only. */
export function enumValues(type: DocgenType | undefined): unknown[] | undefined {
  if (type === undefined) return undefined;
  const parts = partsOf(type);
  if (parts.length === 0 || parts.some((p) => p.name !== 'enum')) return undefined;
  const values = parts.flatMap((p) =>
    (p.value ?? []).map((v): unknown => {
      const text = 'value' in v && typeof v.value === 'string' ? v.value : '';
      const s = /^(?<q>['"])(?<s>[\s\S]*)\k<q>$/u.exec(text)?.groups?.['s'];
      return s ?? Number(text);
    }),
  );
  return values.length > 0 ? values : undefined;
}

/** The one type a prop has, `null` aside. */
export function singleType(type: DocgenType | undefined): DocgenType | undefined {
  const parts = type === undefined ? [] : partsOf(type);
  return parts.length === 1 ? parts[0] : undefined;
}
