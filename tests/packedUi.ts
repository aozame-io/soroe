/**
 * `@soroe/ui` as npm gets it, for the tests of the packages that need it installed beside them. Packing
 * it is about 40 seconds of work, and `bun test --parallel` runs six such files at the same time: on
 * the four cores of CI they held each other up until their hooks ran out of time. So the first one
 * packs it, and the others wait for that and copy it.
 */
import { cp, link, mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const KEPT = join(ROOT, 'node_modules/.cache/soroe-packed-ui');
const DAY = 86_400_000;

/**
 * How long a hook that packs `@soroe/ui`, or that calls `installUi`, may take. The files that need it wait for the one
 * that packs, which took about a minute in CI beside the other tests, and over two on a slow machine.
 */
export const PACK_TIME = 240_000;

/** Changes with everything the package is made from: its source, the icons, what is installed, and Bun. */
async function sourceHash(): Promise<string> {
  const files = await Array.fromAsync(
    new Bun.Glob('packages/{ui,icons}/**/*').scan({ cwd: ROOT, dot: true }),
  );
  const own = files.filter((file) => !/\/(?:node_modules|tests)\//u.test(file)).toSorted();
  const hash = new Bun.CryptoHasher('sha256').update(Bun.version);
  const texts = await Promise.all(
    ['bun.lock', ...own].map(
      async (file) => [file, await Bun.file(join(ROOT, file)).bytes()] as const,
    ),
  );
  texts.forEach(([file, bytes]) => {
    hash.update(`\n${file} ${String(bytes.length)}\n`).update(bytes);
  });
  return hash.digest('hex').slice(0, 16);
}

async function isThere(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** Whether the process that packs is still running. One that was stopped leaves its lock behind. */
async function isHeld(lock: string): Promise<boolean> {
  const pid = Number(
    await Bun.file(lock)
      .text()
      .catch(() => ''),
  );
  if (pid === 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Takes the lock, which names its process from the start: a link appears with its content or not at all. */
async function take(lock: string): Promise<boolean> {
  const mine = `${lock}.${String(process.pid)}`;
  await Bun.write(mine, String(process.pid));
  try {
    await link(mine, lock);
    return true;
  } catch {
    return false;
  } finally {
    await rm(mine, { force: true });
  }
}

/** What earlier sources left. Not the newer ones, which another run may be copying. */
async function tidy(): Promise<void> {
  const names = await readdir(KEPT);
  await Promise.all(
    names.map(async (name) => {
      const path = join(KEPT, name);
      const { mtimeMs } = await stat(path).catch(() => ({ mtimeMs: Date.now() }));
      if (Date.now() - mtimeMs > DAY) await rm(path, { recursive: true, force: true });
    }),
  );
}

/**
 * In a process of its own. Most of the work is writing the types, which holds up everything else in its
 * process: the caller packs its own package at the same time, and would wait for one after the other.
 */
async function pack(kept: string): Promise<void> {
  const making = `${kept}.${String(process.pid)}`;
  await Bun.$`${process.execPath} ${join(ROOT, 'packages/ui/pack.ts')} ${making}`.cwd(ROOT).quiet();
  try {
    // In one step, so that nobody copies half of it
    await rename(making, kept);
  } catch (error) {
    // Two can get here when the lock of a stopped process is taken away. The first one is as good
    await rm(making, { recursive: true, force: true });
    if (!(await isThere(kept))) throw error;
  }
}

/** Writes the package into `outdir`, as `packUi` does. */
export async function installUi(outdir: string): Promise<void> {
  await mkdir(KEPT, { recursive: true });
  const kept = join(KEPT, await sourceHash());
  const lock = `${kept}.lock`;
  /* oxlint-disable no-await-in-loop -- ほかのプロセスが作り終わるのを、順に待つ */
  // oxlint-disable-next-line no-restricted-syntax -- ほかのプロセスが作り終わるのを、順に待つ
  while (!(await isThere(kept))) {
    if (await take(lock)) {
      try {
        if (!(await isThere(kept))) await pack(kept);
        await tidy();
      } finally {
        await rm(lock, { force: true });
      }
    } else if (await isHeld(lock)) await Bun.sleep(200);
    else await rm(lock, { force: true });
  }
  /* oxlint-enable no-await-in-loop */
  await cp(kept, outdir, { recursive: true });
}
