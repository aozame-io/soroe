// @ts-check
/**
 * `@soroe/soroe/vitest`: ストーリーを 1 つずつ Vitest のテストにするプラグイン。
 *
 * Vitest は Node でも Bun でも動かせるので、**Node で読める素の JS で書く**（Node は node_modules の
 * .ts を動かさない）。カタログの設定を読むのは src/vitest.ts で、Node のときは bun を起こして聞く。
 * 型は src/vitest.ts にある。
 */
import { resolve } from 'node:path';

import { askBun, reader } from './vitestSettings.js';

const EXPORTS_QUERY = 'soroe-exports';

/** @typedef {import('../src/vitest.ts').SoroeTestOptions} SoroeTestOptions */
/** @typedef {import('../src/vitest.ts').VitestSettings} VitestSettings */

/**
 * @param {string} root
 * @param {SoroeTestOptions} options
 * @returns {Promise<VitestSettings>}
 */
async function readSettings(root, options) {
  if ('bun' in process.versions) {
    /** @type {typeof import('../src/vitest.ts')} */
    // oxlint-disable-next-line typescript/no-unsafe-assignment -- 型は上の行のとおり
    const { vitestSettings } = await import(reader.href);
    return vitestSettings(root, options);
  }
  return askBun(root, options);
}

/**
 * @param {SoroeTestOptions} [options]
 * @returns {import('../src/vitest.ts').SoroeVitePlugin}
 */
export function soroeTest(options = {}) {
  let root = process.cwd();
  /** @type {VitestSettings | undefined} */
  let settings;
  return {
    name: 'soroe:test',
    // After other plugins (JSX, TypeScript) so the footer is appended to plain JavaScript.
    enforce: 'post',
    async config(user) {
      if (typeof user === 'object' && user !== null && 'root' in user)
        root = resolve(typeof user.root === 'string' ? user.root : root);
      settings = await readSettings(root, options);
      return {
        test: {
          include: settings.include,
          // Vitest's defaults, and the stories written in Svelte: Vite's Svelte plugin compiles them
          // to a component without story exports.
          exclude: ['**/node_modules/**', '**/.git/**', '**/*.stories.svelte'],
          // Soroe is TypeScript, which Node does not run inside node_modules
          server: { deps: { inline: [/[\\/]@soroe[\\/]/u] } },
        },
        optimizeDeps: { include: settings.deps },
        ...(settings.conditions === undefined
          ? {}
          : { resolve: { conditions: settings.conditions } }),
      };
    },
    async transform(code, id) {
      const [path = id, query = ''] = id.split('?');
      const file = path.replaceAll('\\', '/');
      if (
        settings === undefined ||
        query.includes(EXPORTS_QUERY) ||
        file.includes('/node_modules/') ||
        !new RegExp(settings.filter, 'u').test(file)
      )
        return undefined;
      // A stories file that was added while Vitest is watching
      if (!Object.hasOwn(settings.footers, file)) settings = await readSettings(root, options);
      const footer = settings.footers[file];
      return footer === undefined ? undefined : { code: `${code}\n${footer}`, map: null };
    },
  };
}
