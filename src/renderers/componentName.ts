import { docgenOf } from '../docgen/registry';
import { isRecord } from '../guards';

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v !== '' ? v : undefined;

/**
 * The name a JSX component has in its source, for the code shown to the reader. A built catalog is
 * minified, so the function's own `name` is a letter there: `displayName` and the name its docgen was
 * written under come first.
 */
export function componentName(c: unknown): string | undefined {
  if (typeof c === 'string') return text(c);
  if (typeof c !== 'function' && !isRecord(c)) return undefined;
  const docgen = docgenOf(c);
  return (
    text(Reflect.get(c, 'displayName')) ??
    (isRecord(docgen) ? text(docgen['displayName']) : undefined) ??
    text(Reflect.get(c, 'name'))
  );
}
