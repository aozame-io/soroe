/** Logged values of the Actions tab as text and as tree items (Storybook's inspector). */
import type { TreeItem } from '#ui/jsx';

import { isRecord } from '../../../shared/guards';

const MAX_PREVIEW = 200;

/** One line for a serialized value (events and elements are sent as markers by the preview). */
export function formatValue(v: unknown): string {
  if (isRecord(v)) {
    const { __event: event, __element: element, ...rest } = v;
    if (typeof event === 'string') {
      const extra = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
      return `${event}Event${extra}`;
    }
    if (typeof element === 'string') return `<${element} />`;
  }
  if (v === undefined) return 'undefined';
  if (typeof v === 'function' || typeof v === 'symbol') return 'fn()';
  const json = JSON.stringify(v);
  return json.length > MAX_PREVIEW ? `${json.slice(0, MAX_PREVIEW)}…` : json;
}

/** The markers of the preview's serializer: shown in the one line, not as rows of their own. */
const MARKERS = new Set(['__event', '__element', '__fn']);

/** What a value opens into: items in order, keys sorted as in Storybook. Nothing for plain values. */
export function childrenOf(value: unknown): [string, unknown][] | undefined {
  if (Array.isArray(value)) {
    return value.length === 0 ? undefined : value.map((item, i) => [String(i), item]);
  }
  if (!isRecord(value) || value instanceof Date || value instanceof RegExp) return undefined;
  const keys = Object.keys(value)
    .filter((key) => !MARKERS.has(key))
    .toSorted();
  return keys.length === 0 ? undefined : keys.map((key) => [key, value[key]]);
}

function valueItem(id: string, key: string, value: unknown, text: string): TreeItem {
  const children = childrenOf(value)?.map(([name, child]) =>
    valueItem(`${id}.${name}`, name, child, formatValue(child)),
  );
  const title = text === '' ? `${key}:` : `${key}: ${text}`;
  return children === undefined ? { id, title } : { id, title, children };
}

/** A call as a tree: the name with its arguments in one line, then a row for each argument. */
export const callItem = (name: string, args: unknown[]): TreeItem =>
  valueItem('$', name, args, args.map((arg) => formatValue(arg)).join(', '));

/** The items that are open at first: `level` levels from the top (Storybook's `expandLevel`). */
export function openTo(item: TreeItem, level: number): string[] {
  if (level <= 0 || item.children === undefined) return [];
  return [item.id, ...item.children.flatMap((child) => openTo(child, level - 1))];
}
