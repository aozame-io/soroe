import { existsSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import type { RendererName, UserConfig } from './define';
export type { RendererName, UserConfig } from './define';
export { defineConfig } from './define';

export type ResolvedConfig = {
  root: string;
  configFile?: string;
  preview?: string;
  staticDir?: string;
  previewHead: string;
  define: Record<string, string>;
  /** Absolute path to the renderer module. */
  rendererPath: string;
  /** Working directory for generated files. */
  cacheDir: string;
} & Required<
  Omit<UserConfig, 'preview' | 'staticDir' | 'previewHead' | 'define'>
>

const CONFIG_FILES = [
  'web-catalog.config.ts',
  'web-catalog.config.tsx',
  'web-catalog.config.js',
  'web-catalog.config.mjs',
];
const PREVIEW_FILES = [
  '.web-catalog/preview.ts',
  '.web-catalog/preview.tsx',
  'catalog.preview.ts',
  'catalog.preview.tsx',
];

const BUILTIN_RENDERERS: Record<RendererName, string> = {
  react: resolve(import.meta.dir, 'renderers/react.tsx'),
  vanilla: resolve(import.meta.dir, 'renderers/vanilla.ts'),
  hono: resolve(import.meta.dir, 'renderers/hono.tsx'),
};

export async function loadConfig(
  rootArg = process.cwd(),
  overrides: Partial<UserConfig> = {},
): Promise<ResolvedConfig> {
  const root = resolve(rootArg);
  let user: UserConfig = {};
  let configFile: string | undefined;
  for (const name of CONFIG_FILES) {
    const p = join(root, name);
    if (existsSync(p)) {
      configFile = p;
      // cache-bust so that `dev` can reload the config
      const mod = await import(`${p}?t=${Date.now()}`);
      user = (mod.default ?? mod) as UserConfig;
      break;
    }
  }
  user = { ...user, ...stripUndefined(overrides) };

  const abs = (p: string) => (isAbsolute(p) ? p : join(root, p));

  let preview = user.preview ? abs(user.preview) : undefined;
  if (!preview) {
    for (const f of PREVIEW_FILES) {
      if (existsSync(join(root, f))) {
        preview = join(root, f);
        break;
      }
    }
  }

  const rendererName = user.renderer ?? (await detectRenderer(root));
  const rendererPath =
    rendererName in BUILTIN_RENDERERS
      ? BUILTIN_RENDERERS[rendererName as RendererName]
      : rendererName.startsWith('.') || isAbsolute(rendererName)
        ? abs(rendererName)
        : rendererName;

  const staticDir = user.staticDir
    ? abs(user.staticDir)
    : existsSync(join(root, 'public'))
      ? join(root, 'public')
      : undefined;

  return {
    root,
    configFile,
    stories: user.stories ?? [
      'src/**/*.stories.{ts,tsx,js,jsx,mjs}',
      'stories/**/*.stories.{ts,tsx,js,jsx,mjs}',
    ],
    docs: user.docs ?? ['src/**/*.docs.md', 'docs/**/*.md'],
    renderer: rendererName,
    rendererPath,
    preview,
    staticDir,
    outDir: abs(user.outDir ?? 'catalog-static'),
    title: user.title ?? 'Web Catalog',
    port: user.port ?? 6006,
    previewHead: user.previewHead ?? '',
    titlePrefix: user.titlePrefix ?? 'src/',
    define: user.define ?? {},
    cacheDir: join(root, 'node_modules', '.cache', 'web-catalog'),
  };
}

async function detectRenderer(root: string): Promise<RendererName> {
  try {
    const pkg = await Bun.file(join(root, 'package.json')).json();
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
    if (deps.react && deps['react-dom']) return 'react';
    if (deps.hono) return 'hono';
  } catch {}
  return 'vanilla';
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
