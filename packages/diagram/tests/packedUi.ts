/** `@soroe/ui` as npm has it, for the tests of the diagram editor, which need it installed beside a packed package. */
import { cp } from 'node:fs/promises';
import { dirname } from 'node:path';

/** Writes the package into `outdir`. */
export async function installUi(outdir: string): Promise<void> {
  const from = dirname(Bun.fileURLToPath(import.meta.resolve('@soroe/ui/package.json')));
  await cp(from, outdir, { recursive: true });
}
