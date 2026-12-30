import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { bunfigPlugins } from '../../src/server/config/bunfigPlugins';

const root = join(tmpdir(), `soroe-plugins-${process.pid}`);
afterAll(() => rm(root, { recursive: true, force: true }));

test('reads [serve.static] plugins and resolves them against the project', async () => {
  await Bun.write(join(root, 'local.ts'), 'export default { name: "x", setup() {} };');
  await Bun.write(join(root, 'bunfig.toml'), '[serve.static]\nplugins = ["./local.ts"]\n');
  expect(await bunfigPlugins(root)).toEqual([join(root, 'local.ts')]);
  // package specifiers are resolved from the project (the example uses this repository's node_modules)
  const [pkg] = await bunfigPlugins(join(import.meta.dir, '../../examples/tailwind'));
  expect(pkg).toContain(join('node_modules', 'bun-plugin-tailwind'));
});

test('no bunfig.toml or no plugins means no plugins', async () => {
  expect(await bunfigPlugins(join(root, 'missing'))).toEqual([]);
  const other = join(root, 'other');
  await Bun.write(join(other, 'bunfig.toml'), '[install]\nexact = true\n');
  expect(await bunfigPlugins(other)).toEqual([]);
});

test('dev started from another directory still runs the project bunfig plugins', async () => {
  const repo = join(import.meta.dir, '../..');
  const proc = Bun.spawn(
    ['bun', 'src/cli.ts', 'dev', '--cwd', 'examples/tailwind', '--port', '0'],
    { cwd: repo, stdout: 'pipe', stderr: 'inherit', env: { ...process.env, NO_COLOR: '1' } },
  );
  try {
    let out = '';
    const decoder = new TextDecoder();
    let url: string | undefined;
    // oxlint-disable-next-line no-restricted-syntax -- 出力を届いた分から読み、アドレスが出たら読むのをやめる
    for await (const chunk of proc.stdout) {
      out += decoder.decode(chunk);
      url = /http:\/\/\S+?\//u.exec(out)?.[0];
      if (url !== undefined) break;
    }
    expect(url).toBeDefined();
    const text = async (path: string): Promise<string> => {
      const res = await fetch(new URL(path, url));
      return res.text();
    };
    const iframe = await text('iframe.html');
    const hrefs = [...iframe.matchAll(/href="([^"]+\.css)"/gu)].map((m) => m[1] ?? '');
    const css = await Promise.all(hrefs.map(text));
    expect(css.join('\n')).toContain('.bg-brand-500');
  } finally {
    proc.kill();
    await proc.exited;
  }
}, 20_000);
