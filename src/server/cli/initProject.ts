/** What `soroe init` reads off the project: the bundler plugin it needs, and how its commands are run. */

import { join } from 'node:path';

import { dependencyNames, packageDependencies } from '../../compile/bundler/packageJson';
import { Table } from '../../shared/model/lists';
import { read, readJson } from '../../shared/model/read';

type Bunfig = { name: string; file: string };

export type Setup = {
  /** The content of `soroe.config.ts`. */
  config: string;
  /** The `bunfig.toml` the project needs, if any: the name of its plugin, and the whole file. */
  bunfig: Bunfig | undefined;
  /** Which example to write (`exampleFiles`). */
  example: string;
  /** Packages the preset needs and the framework does not bring: name and range, for `devDependencies`. */
  packages?: Record<string, string>;
};

const bunfig = (name: string, more = ''): Bunfig => ({
  name,
  file: `[serve.static]\nplugins = ["${name}"]\n${more}`,
});

/** An order to start from: without one, pages of `docs` come after all stories. Names not there yet do nothing. */
const ORDER = `  // Order of the sidebar: what to read first, then the parts, then whole screens ('*' is the rest)
  storySort: { order: ['Welcome', 'Guide', 'Components', 'Pages', '*'] },
`;

const preset = (name: string, call: string): string => `import { defineConfig } from '@soroe/soroe';
import { ${name} } from '@soroe/soroe/${name}';

export default defineConfig({
  ...${call},
  title: 'My Catalog',
${ORDER}});
`;

/** The frameworks that have a preset, by the dependency that tells them. The first found wins. */
const FRAMEWORKS: [dep: string, setup: (renderer: string) => Setup][] = [
  [
    'next',
    () => ({
      config: preset('nextjs', 'nextjs({ root: import.meta.dirname })'),
      bunfig: bunfig(
        '@soroe/soroe/nextjs/plugin',
        '# On the dev server, inline process.env.NEXT_PUBLIC_* (soroe build reads .env itself)\nenv = "NEXT_PUBLIC_*"\n',
      ),
      example: 'react',
    }),
  ],
  [
    'nuxt',
    () => ({
      config: preset('nuxt', 'nuxt()'),
      bunfig: bunfig('@soroe/soroe/nuxt/plugin'),
      example: 'vue',
    }),
  ],
  [
    '@sveltejs/kit',
    () => ({
      config: preset('sveltekit', 'sveltekit()'),
      bunfig: bunfig('@soroe/soroe/sveltekit/plugin'),
      example: 'svelte',
    }),
  ],
  [
    'astro',
    (renderer) => {
      // Components of a UI framework (islands) can have stories next to those of `.astro` files
      const islands = ['react', 'preact', 'vue'].includes(renderer) ? renderer : undefined;
      const options = islands === undefined ? '' : `islands: '${islands}', `;
      return {
        config: preset('astro', `astro({ ${options}root: import.meta.dirname })`),
        bunfig: bunfig('@soroe/soroe/astro/plugin'),
        example: 'astro',
        // Astro 7 compiles with @astrojs/compiler-rs and no longer brings this one
        packages: { '@astrojs/compiler': '^4.0.0' },
      };
    },
  ],
];

/** The plugins that compile component files, by renderer, and the Vite plugin that makes them needless. */
const PLUGINS: Record<string, { name: string; vite?: string }> = {
  vue: { name: '@soroe/soroe/plugins/vue', vite: '@vitejs/plugin-vue' },
  svelte: { name: '@soroe/soroe/plugins/svelte', vite: '@sveltejs/vite-plugin-svelte' },
  angular: { name: '@soroe/soroe/plugins/angular' },
};

/**
 * The `bunfig.toml` a Vue, Svelte or Angular project needs for its components. None for other
 * renderers, and none when the project's Vite config has the plugin (Soroe reads it there).
 */
async function componentPlugin(
  renderer: string,
  viteConfig: string | undefined,
): Promise<Bunfig | undefined> {
  const plugin = PLUGINS[renderer];
  if (plugin === undefined) return undefined;
  const vite = viteConfig === undefined ? '' : await Bun.file(viteConfig).text();
  if (plugin.vite !== undefined && vite.includes(plugin.vite)) return undefined;
  return bunfig(plugin.name);
}

/**
 * What to write for the project in `root`: the preset of its framework (Next.js, Nuxt, SvelteKit,
 * Astro) when its `package.json` has one, and otherwise the renderer alone.
 */
export async function projectSetup(
  root: string,
  renderer: string,
  viteConfig: string | undefined,
): Promise<Setup> {
  const deps = dependencyNames(packageDependencies(root));
  const framework = FRAMEWORKS.find(([dep]) => deps.includes(dep));
  if (framework !== undefined) return framework[1](renderer);
  const extensions = renderer === 'svelte' ? 'ts,tsx,js,jsx,svelte' : 'ts,tsx,js,jsx';
  return {
    config: `import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['src/**/*.stories.{${extensions}}'],
  renderer: '${renderer}',
  title: 'My Catalog',
${ORDER}});
`,
    bunfig: await componentPlugin(renderer, viteConfig),
    example: renderer,
  };
}

/**
 * Adds to the `devDependencies` of the project those of `packages` that it neither names nor has
 * installed. Returns the names added. The file keeps its indentation.
 */
export async function addPackages(
  root: string,
  packages: Record<string, string>,
): Promise<string[]> {
  const file = Bun.file(join(root, 'package.json'));
  if (!(await file.exists())) return [];
  const text = await file.text();
  // All of it, as it is written back
  const pkg = readJson(Table, text);
  if (pkg === undefined) return [];
  const named = dependencyNames(packageDependencies(root));
  const there = await Promise.all(
    Object.keys(packages).map((name) =>
      Bun.file(join(root, 'node_modules', name, 'package.json')).exists(),
    ),
  );
  const missing = Object.entries(packages).filter(
    ([name], i) => !named.includes(name) && there[i] !== true,
  );
  if (missing.length === 0) return [];
  const dev = read(Table, pkg['devDependencies']) ?? {};
  const sorted = Object.entries({ ...dev, ...Object.fromEntries(missing) }).toSorted(([a], [b]) =>
    a < b ? -1 : 1,
  );
  const indent = /^(?<indent>[ \t]+)"/mu.exec(text)?.groups?.['indent'] ?? '  ';
  const next = { ...pkg, devDependencies: Object.fromEntries(sorted) };
  await Bun.write(file, `${JSON.stringify(next, null, indent)}\n`);
  return missing.map(([name]) => name);
}

const INSTALLERS = ['pnpm', 'yarn', 'npm'];

/** The command that installs what `package.json` names, for the package manager that ran `init`. */
export function installCommand(userAgent = ''): string {
  return `${INSTALLERS.find((name) => userAgent.startsWith(`${name}/`)) ?? 'bun'} install`;
}

const RUNNERS: [agent: string, command: string][] = [
  ['pnpm', 'pnpm exec soroe dev'],
  ['yarn', 'yarn soroe dev'],
  ['npm', 'npx soroe dev'],
];

/**
 * The command that starts the catalog, for the package manager that ran `init`
 * (`npm_config_user_agent`, e.g. `pnpm/10.1.0 npm/? node/v24.0.0 linux x64`).
 */
export function runCommand(userAgent = ''): string {
  return RUNNERS.find(([name]) => userAgent.startsWith(`${name}/`))?.[1] ?? 'bunx soroe dev';
}
