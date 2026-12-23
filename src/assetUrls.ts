/** URLs of imported files (images, fonts) in the static build. */
import { basename } from 'node:path';

import type { BuildArtifact } from 'bun';

import { outputPath } from './iframe';

/**
 * The build's files by URL path.
 * An imported image or font is a string relative to the script (`"./logo-1a2b3c4d.svg"`), but in
 * `<img src>` the browser resolves it against the page, one folder up. Make it the file's full URL.
 */
export async function resolveAssetUrls(outputs: BuildArtifact[]): Promise<Map<string, Blob>> {
  const files = new Map<string, Blob>(outputs.map((o) => [outputPath(o.path), o]));
  const assets = new Set(
    [...files.keys()]
      .filter((path) => !/\.(?:js|css|html|map)$/u.test(path))
      .map((p) => basename(p)),
  );
  if (assets.size === 0) return files;
  const scripts = [...files].filter(([path]) => path.endsWith('.js'));
  await Promise.all(
    scripts.map(async ([path, blob]) => {
      const text = await blob.text();
      const resolved = text.replaceAll(/(["'`])\.\/([^"'`/\\]+)\1/gu, (literal, _quote, name) =>
        assets.has(String(name)) ? `new URL(${literal},import.meta.url).href` : literal,
      );
      if (resolved !== text) files.set(path, new Blob([resolved], { type: blob.type }));
    }),
  );
  return files;
}
