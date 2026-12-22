/** A folder for generated modules whose changes Bun's dev server must notice. */
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Bun's dev server treats everything under node_modules as unchanging, and that is where the cache
 * folder usually is. Generated files that change while it runs live in the OS temp dir then, in a
 * folder per `key`.
 */
export function watchedDir(cacheDir: string, name: string, key = cacheDir): string {
  return cacheDir.split(/[\\/]/u).includes('node_modules')
    ? join(tmpdir(), `soroe-${name}`, Bun.hash(key).toString(36))
    : join(cacheDir, name);
}
