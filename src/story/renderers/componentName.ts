import { registeredName } from '../../shared/csf/componentNames';
import { docgenOf } from '../../shared/docgen/registry';
import { isRecord } from '../../shared/guards';

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v !== '' ? v : undefined;

/**
 * The name a JSX component has in its source, for the code shown to the reader. A built catalog is
 * minified, so the function's own `name` is a letter there: `displayName`, the name its docgen was
 * written under and the name its story file gives it come first.
 */
export function componentName(c: unknown): string | undefined {
  if (typeof c === 'string') return text(c);
  if (typeof c !== 'function' && !isRecord(c)) return undefined;
  const docgen = docgenOf(c);
  return (
    text(Reflect.get(c, 'displayName')) ??
    (isRecord(docgen) ? text(docgen['displayName']) : undefined) ??
    registeredName(c) ??
    text(Reflect.get(c, 'name'))
  );
}
