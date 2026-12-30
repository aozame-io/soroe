/** Style settings that a project keeps outside of its stylesheets (the `css` part of a Vite config). */
import type { StyleSource } from './languages';

/** A step before the preprocessor: the new source, and the files it was made from. */
type EarlyTransform = (
  style: StyleSource,
) => Promise<{ source: string; files: string[]; readsSources: boolean }>;

export type StyleSettings = {
  less?: Record<string, unknown> | undefined;
  stylus?: Record<string, unknown> | undefined;
  /** PostCSS settings, or the folder of its config file. */
  postcss?: Record<string, unknown> | string | undefined;
  /** Extra names for the classes of CSS Modules, as postcss-modules' `localsConvention`. */
  localsConvention?: string | undefined;
  transform?: EarlyTransform | undefined;
};

// On globalThis: Bun may load the plugins apart from the server's copy of this module
const SETTINGS = Symbol.for('soroe.styles.settings');

function all(): Map<string, StyleSettings> {
  const existing: unknown = Reflect.get(globalThis, SETTINGS);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのは setStyleSettings だけ
  if (existing instanceof Map) return existing as Map<string, StyleSettings>;
  const created = new Map<string, StyleSettings>();
  Reflect.set(globalThis, SETTINGS, created);
  return created;
}

export function setStyleSettings(root: string, settings: StyleSettings): void {
  all().set(root, settings);
}

export const styleSettings = (root: string): StyleSettings => all().get(root) ?? {};

/** `additionalData` of a preprocessor's options: source put before every stylesheet. */
export async function withAdditionalData(
  source: string,
  file: string,
  data: unknown,
): Promise<string> {
  if (typeof data === 'string') return `${data}\n${source}`;
  if (typeof data !== 'function') return source;
  const result: unknown = await Reflect.apply(data, undefined, [source, file]);
  const code: unknown =
    typeof result === 'object' && result !== null ? Reflect.get(result, 'content') : result;
  return typeof code === 'string' ? code : source;
}

const CONVENTIONS: Record<string, { pattern: string; keep: boolean }> = {
  camelCase: { pattern: '[-_]+(.)?', keep: true },
  camelCaseOnly: { pattern: '[-_]+(.)?', keep: false },
  dashes: { pattern: '-+(\\w)', keep: true },
  dashesOnly: { pattern: '-+(\\w)', keep: false },
};

/** The code of a module that exports the classes of the CSS Module `from`, named by the convention. */
export function classNames(from: string, root: string): string {
  const { localsConvention } = styleSettings(root);
  const convention = localsConvention === undefined ? undefined : CONVENTIONS[localsConvention];
  if (convention === undefined) return `export { default } from ${from};\n`;
  const renamed = `Object.fromEntries(Object.entries(classes).map(([name, value]) => [name.replace(/${convention.pattern}/g, (_, next) => next?.toUpperCase() ?? ''), value]))`;
  return `import classes from ${from};\nexport default ${convention.keep ? `{ ...${renamed}, ...classes }` : renamed};\n`;
}
