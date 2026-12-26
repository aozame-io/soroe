/** The frameworks that the editor is made for, and the class names it has in the package: for build.ts and pack.ts. */

/** The condition of `#jsx` in package.json → where the framework's JSX runtime is. */
export const SOURCES = { preact: 'preact', react: 'react', hono: 'hono/jsx' } as const;
export type Framework = keyof typeof SOURCES;
export const FRAMEWORKS = ['preact', 'react', 'hono'] as const satisfies Framework[];

/** `btn` in button.module.css → `soroe-button-btn`; the file's name is not said twice. */
const fixedName = (file: string, name: string): string =>
  name === file || name.startsWith(`${file}-`) ? `soroe-${name}` : `soroe-${file}-${name}`;

/**
 * Renames the classes in the selectors of a CSS Module, and gives the map for the script. The names are fixed
 * here, not hashed by the app's bundler: a page that hono/jsx renders on the server has only the stylesheet.
 */
export function fixNames(file: string, css: string): { css: string; names: Map<string, string> } {
  const names = new Map<string, string>();
  const fixed = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '').replaceAll(/[^{};]+(?=\{)/gu, (selector) =>
    selector.replaceAll(/\.(?<name>-?[a-z_][\w-]*)/giu, (_, name: string) => {
      names.set(name, fixedName(file, name));
      return `.${fixedName(file, name)}`;
    }),
  );
  return { css: fixed, names };
}
