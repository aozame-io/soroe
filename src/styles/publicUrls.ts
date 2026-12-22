/** `url('/logo.png')` in a stylesheet: a file of `staticDirs`, left as written (as Vite does). */
// oxlint-disable node/no-sync -- Bun のプラグインの onResolve は同期で答える
import { existsSync } from 'node:fs';

import type { PluginBuilder } from 'bun';

const ASSET =
  /^\/[^?#]*\.(?:png|jpe?g|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf|eot|mp4|webm)(?:[?#].*)?$/iu;

/** Bun fails on them otherwise: it looks for the file at the root of the disk. */
export function externalPublicUrls(build: PluginBuilder): void {
  build.onResolve({ filter: ASSET }, ({ path, importer }) =>
    /\.(?:css|s[ac]ss)$/u.test(importer) && !existsSync(path.replace(/[?#].*$/u, ''))
      ? { path, external: true }
      : undefined,
  );
}
