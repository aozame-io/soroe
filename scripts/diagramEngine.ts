/**
 * Builds the sums that the diagram editor does in Rust (`packages/diagram/engine`) as WebAssembly, and puts them as text
 * into `packages/diagram/src/engine/wasm.ts`. That file is committed: the catalogs, the tests and the package read it, and
 * nobody who does not change the Rust code needs Rust.
 *
 * usage: bun scripts/diagramEngine.ts <build | check>
 */
import { join } from 'node:path';

const ENGINE = join(import.meta.dir, '../packages/diagram/engine');
const OUT = join(import.meta.dir, '../packages/diagram/src/engine/wasm.ts');
const TARGET = 'wasm32-unknown-unknown';

const task = process.argv[2] ?? '';
if (!['build', 'check'].includes(task)) {
  console.error('usage: bun scripts/diagramEngine.ts <build | check>');
  process.exit(1);
}

await Bun.$`rustup toolchain install`.cwd(ENGINE).quiet();
await Bun.$`rustup target add ${TARGET}`.cwd(ENGINE).quiet();
await Bun.$`cargo build --release --locked --target ${TARGET}`.cwd(ENGINE).env({
  ...process.env,
  // The paths of this machine would otherwise be in the file, and make it another one on the next
  RUSTFLAGS: `--remap-path-prefix=${ENGINE}=engine`,
});
const built = Bun.file(join(ENGINE, `target/${TARGET}/release/soroe_diagram_engine.wasm`));
const text = Buffer.from(await built.arrayBuffer()).toString('base64');
const module = `/** Made by \`mise run engine:build\` from \`packages/diagram/engine\`. Not to be edited. */
export const WASM =
  '${text}';
`;
if (task === 'build') {
  await Bun.write(OUT, module);
  console.log(`engine: ${String(built.size)} bytes`);
} else if ((await Bun.file(OUT).text()) !== module) {
  console.error(
    'engine: src/engine/wasm.ts は今の Rust から作ったものではありません。mise run engine:build で作り直してください',
  );
  process.exit(1);
}
