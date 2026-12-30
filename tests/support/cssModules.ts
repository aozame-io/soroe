/**
 * `bun test` gives `*.module.css` imports no class names (Bun 1.5.0: an empty object). Here they
 * get stable ones, `soroe-<name in the file>` (a state such as `is-active` as it is written), so tests can find elements by class. In the browser
 * Bun adds a hash instead; nothing outside the tests may rely on either form.
 * Preloaded by bunfig.toml.
 */
import { plugin } from 'bun';

const CLASS = /\.(?<name>-?[a-z_][\w-]*)/giu;

const STATE = /^(?:is|has|no)-|^panel-right$/u;

/** Class names in the selectors of a stylesheet (comments, strings and values left out). */
export function classNames(css: string): Set<string> {
  const selectors = css
    .replaceAll(/\/\*[\s\S]*?\*\//gu, '')
    .replaceAll(/@import[^;]+;/gu, '')
    .replaceAll(/\{[^{}]*\}/gu, '{}')
    .replaceAll(/:global\([^)]*\)/gu, '');
  return new Set([...selectors.matchAll(CLASS)].map((m) => m.groups?.['name'] ?? ''));
}

plugin({
  name: 'css-modules-in-tests',
  setup(build) {
    // Projects that tests write to a temp folder keep Bun's own behavior
    build.onLoad({ filter: /\/(?:src|packages)\/.*\.module\.css$/u }, async ({ path }) => {
      const names = [...classNames(await Bun.file(path).text())];
      return {
        exports: {
          default: Object.fromEntries(
            names.map((name) => [name, STATE.test(name) ? name : `soroe-${name}`]),
          ),
        },
        loader: 'object',
      };
    });
  },
});
