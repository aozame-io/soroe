/**
 * 読み上げの試験が相手にするカタログを 1 つ、ビルドして配る（`bun e2e/screenReader/serve.ts <react|ui>`）。
 *
 * e2e/servers.ts の `commandOf` はシェルの `&&` と `exec` と `$PWD` で書いてあり、Windows の cmd では動かない。
 * 読み上げの試験は Windows（NVDA）でも回すので、ここは Bun から起こす。
 */
import { resolve } from 'node:path';

import { SERVERS } from '../servers';
import { SR_PORTS, type SrCatalog } from './targets';

const name = process.argv[2];
if (name !== 'react' && name !== 'ui') throw new Error('usage: serve.ts <react|ui>');
const catalog: SrCatalog = name;

const root = resolve(import.meta.dir, '../..');
const { cwd } = SERVERS[catalog];
const out = resolve(root, 'e2e/.out', `sr-${catalog}`);
const cli = [process.execPath, 'src/cli.ts'];

const build = Bun.spawn([...cli, 'build', '--cwd', cwd, '-o', out], {
  cwd: root,
  stdout: 'inherit',
  stderr: 'inherit',
});
if ((await build.exited) !== 0) throw new Error(`soroe build failed in ${cwd}`);

const preview = Bun.spawn(
  [...cli, 'preview', '--cwd', cwd, '-o', out, '-p', String(SR_PORTS[catalog])],
  { cwd: root, stdout: 'inherit', stderr: 'inherit' },
);
(['SIGINT', 'SIGTERM'] as const).forEach((signal) => {
  process.on(signal, () => preview.kill());
});
process.exitCode = await preview.exited;
