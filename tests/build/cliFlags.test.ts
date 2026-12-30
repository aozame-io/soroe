/** Storybook's dev / build flags: log levels, --exact-port, --smoke-test, --initial-path, --https, --stats-json. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { encodeStories, STORIES_ENV } from '../../src/compile/bundler/devBunfig';
import {
  applyLogLevel,
  optionalValue,
  screenshotOptions,
  tlsOptions,
} from '../../src/server/cli/cliOptions';
import { loadConfig } from '../../src/server/config/config';
import { previewOnlyUrl, withInitialPath } from '../../src/server/dev/cliUrls';
import { startDevServer } from '../../src/server/dev/server';
import { log, setLogLevel } from '../../src/shared/log';

let dir: string;
const out: string[] = [];
const spies: { mockRestore: () => void }[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-flags-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});
afterEach(() => {
  spies.splice(0).forEach((s) => {
    s.mockRestore();
  });
  setLogLevel('info');
  process.exitCode = 0;
});

function capture(): void {
  out.length = 0;
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spies.push(
      spyOn(console, method).mockImplementation((...a: unknown[]) => {
        out.push(a.map(String).join(' '));
      }),
    );
  });
}

describe('log levels', () => {
  test('each level hides the ones below it; ready stays visible with --quiet', () => {
    capture();
    const all = (): void => {
      log.debug('d');
      log.info('i');
      log.warn('w');
      log.error('e');
      log.ready('http://x/', 1, 1, 1);
    };
    setLogLevel('debug');
    all();
    expect(out.filter((l) => l.endsWith(' d')).length).toBe(1);
    out.length = 0;
    setLogLevel('warn');
    all();
    expect(out.some((l) => l.endsWith(' i'))).toBe(false);
    expect(out.some((l) => l.includes('http://x/'))).toBe(true);
    out.length = 0;
    setLogLevel('silent');
    all();
    expect(out).toEqual([]);
  });

  test('--loglevel, --debug and --quiet; the CLI wins over the config logLevel', async () => {
    expect(() => {
      applyLogLevel({ loglevel: 'loud', quiet: false, debug: false });
    }).toThrow('--loglevel must be one of trace, debug, info, warn, error, silent');
    capture();
    applyLogLevel({ quiet: false, debug: true });
    log.debug('shown');
    applyLogLevel({ quiet: true, debug: false });
    log.info('hidden');
    applyLogLevel({ quiet: false, debug: false });
    // The config's logLevel does not override the command line
    await Bun.write(join(dir, 'soroe.config.ts'), `export default { logLevel: 'silent' };`);
    await loadConfig(dir);
    log.warn('still shown');
    applyLogLevel({ loglevel: 'error', quiet: true, debug: true });
    log.warn('hidden too');
    await rm(join(dir, 'soroe.config.ts'));
    expect(out.map((l) => l.split(' ').at(-1))).toEqual(['shown', 'shown']);
  });
});

describe('cli options', () => {
  test('--stats-json takes an optional value', () => {
    expect(optionalValue(['build', '--stats-json'], '--stats-json')).toEqual([
      'build',
      '--stats-json',
      '',
    ]);
    expect(optionalValue(['--stats-json', '--quiet'], '--stats-json')).toEqual([
      '--stats-json',
      '',
      '--quiet',
    ]);
    expect(optionalValue(['--stats-json', 'out'], '--stats-json')).toEqual(['--stats-json', 'out']);
  });

  test('--initial-path becomes the manager path', () => {
    expect(withInitialPath('http://h/', undefined)).toBe('http://h/');
    expect(withInitialPath('http://h/', '')).toBe('http://h/');
    expect(withInitialPath('http://h/', '/docs/a--docs')).toBe('http://h/?path=/docs/a--docs');
    expect(withInitialPath('http://h/', 'story/a--b')).toBe('http://h/?path=/story/a--b');
    expect(previewOnlyUrl('http://h/')).toBe('http://h/iframe.html?navigator=true');
    expect(previewOnlyUrl('http://h/', '/docs/a--docs')).toBe(
      'http://h/iframe.html?id=a--docs&viewMode=docs&navigator=true',
    );
    expect(previewOnlyUrl('http://h/', '/settings/about')).toBe(
      'http://h/iframe.html?navigator=true',
    );
  });

  test('--visual, --update and their folders', () => {
    const off = { visual: false, update: false };
    expect(screenshotOptions(off)).toBeUndefined();
    expect(screenshotOptions({ ...off, update: true, missing: 'skip' })).toEqual({
      update: true,
      dir: undefined,
      reportDir: undefined,
      missing: 'skip',
    });
    expect(screenshotOptions({ ...off, visual: true, snapshots: 's', report: 'r' })).toEqual({
      update: false,
      dir: join(process.cwd(), 's'),
      reportDir: join(process.cwd(), 'r'),
      missing: undefined,
    });
    expect(() => screenshotOptions({ ...off, visual: true, missing: 'x' })).toThrow(
      '--missing must be one of write, fail, skip',
    );
  });

  test('--https needs a certificate and a key', () => {
    expect(() => tlsOptions({})).toThrow('--https needs --ssl-cert and --ssl-key');
    const tls = tlsOptions({ 'ssl-cert': 'c.pem', 'ssl-key': 'k.pem', 'ssl-ca': 'ca.pem' });
    expect(Object.keys(tls)).toEqual(['cert', 'key', 'ca']);
    expect(Object.keys(tlsOptions({ 'ssl-cert': 'c', 'ssl-key': 'k' }))).toEqual(['cert', 'key']);
  });

  test('build --stats-json writes the preview metafile into the output or a folder', async () => {
    capture();
    const outDir = join(dir, 'out');
    await cli(['build', '--cwd', dir, '--renderer', 'vanilla', '-o', outDir, '--stats-json']);
    const stats: unknown = await Bun.file(join(outDir, 'preview-stats.json')).json();
    expect(stats).toHaveProperty('inputs');
    expect(out.join('\n')).toContain('preview stats written to');
    const elsewhere = join(dir, 'stats');
    await cli([
      'build',
      '--cwd',
      dir,
      '--renderer',
      'vanilla',
      '-o',
      outDir,
      '--stats-json',
      elsewhere,
      '--quiet',
    ]);
    expect(await Bun.file(join(elsewhere, 'preview-stats.json')).exists()).toBe(true);
    expect(out.filter((l) => l.includes('built')).length).toBe(1);
  });

  test('build --check runs the whole build, fails like it, and leaves the output folder alone', async () => {
    capture();
    const outDir = join(dir, 'checked');
    const check = ['build', '--check', '--cwd', dir, '--renderer', 'vanilla', '-o', outDir];
    await cli(check);
    expect(process.exitCode).toBe(0);
    expect(out.join('\n')).toContain('nothing written');
    expect(await Bun.file(join(outDir, 'iframe.html')).exists()).toBe(false);

    // An earlier build stays, whether the check passes or fails
    await Bun.write(join(outDir, 'keep.txt'), 'kept');
    await cli(check);
    const broken: [file: string, code: string, message: string][] = [
      ['src/Syntax.stories.ts', 'export default {', 'Syntax.stories.ts'],
      [
        'src/Missing.stories.ts',
        `import './nowhere';\nexport default { title: 'Missing' };\nexport const A = {};\n`,
        './nowhere',
      ],
      ['.soroe/manager.ts', `import './no-addon';\n`, './no-addon'],
    ];
    // oxlint-disable-next-line no-restricted-syntax -- 壊れたファイルを 1 つずつ置いて試す
    for (const [file, code, message] of broken) {
      process.exitCode = 0;
      out.length = 0;
      /* oxlint-disable no-await-in-loop -- 壊れたファイルを 1 つずつ置いて試す */
      await Bun.write(join(dir, file), code);
      await cli(check);
      await rm(join(dir, file));
      /* oxlint-enable no-await-in-loop */
      expect(process.exitCode).toBe(1);
      expect(out.join('\n')).toContain(message);
      expect(out.join('\n')).not.toContain('nothing written');
    }
    expect(await Array.fromAsync(new Bun.Glob('**/*').scan(outDir))).toEqual(['keep.txt']);
  });

  test('build --check writes --stats-json only into a folder of its own', async () => {
    capture();
    const args = ['build', '--check', '--cwd', dir, '--renderer', 'vanilla', '--stats-json'];
    await cli(args);
    expect(process.exitCode).toBe(1);
    expect(out.join('\n')).toContain('give --stats-json a folder');
    process.exitCode = 0;
    const stats = join(dir, 'check-stats');
    await cli([...args, stats]);
    expect(process.exitCode).toBe(0);
    expect(await Bun.file(join(stats, 'preview-stats.json')).exists()).toBe(true);
  });

  test('--no-open is accepted with a warning', async () => {
    capture();
    await cli(['index', '--cwd', dir, '--renderer', 'vanilla', '--no-open']);
    expect(out[0]).toContain('--no-open is deprecated');
  });
});

describe('dev server flags', () => {
  test('--exact-port fails when the port is taken; otherwise the next port is used', async () => {
    const taken = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response('') });
    const port = taken.port ?? 0;
    capture();
    try {
      await expect(
        startDevServer({ cwd: dir, renderer: 'vanilla', host: '127.0.0.1', port, exactPort: true }),
      ).rejects.toThrow(`Port ${String(port)} is not available (--exact-port)`);
      const srv = await startDevServer({ cwd: dir, renderer: 'vanilla', host: '127.0.0.1', port });
      expect(srv.server.port).not.toBe(port);
      expect(srv.errors).toEqual([]);
      await srv.close();
    } finally {
      await taken.stop(true);
    }
  });

  test('--smoke-test exits after the start, with 1 when the index has errors', async () => {
    capture();
    process.env[STORIES_ENV] = encodeStories(dir, []);
    const exit = spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    spies.push(exit);
    try {
      const args = ['dev', '--cwd', dir, '--renderer', 'vanilla', '-p', '16231', '--smoke-test'];
      await cli([...args, '--open', '--host', '127.0.0.1']);
      expect(exit).toHaveBeenLastCalledWith(0);
      await Bun.write(join(dir, 'src/Broken.stories.ts'), 'export default {');
      await cli([...args, '--host', '127.0.0.1']);
      expect(exit).toHaveBeenLastCalledWith(1);
    } finally {
      await rm(join(dir, 'src/Broken.stories.ts'), { force: true });
      Reflect.deleteProperty(process.env, STORIES_ENV);
    }
  });

  const files = (key: string, cert: string): string[] => ['-keyout', key, '-out', cert];

  test.skipIf(Bun.which('openssl') === null)('--https serves over TLS', async () => {
    const key = join(dir, 'key.pem');
    const cert = join(dir, 'cert.pem');
    const subject = ['-subj', '/CN=localhost'];
    const made = Bun.spawnSync(
      ['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', ...subject, ...files(key, cert)],
      { stdout: 'ignore', stderr: 'ignore' },
    );
    expect(made.exitCode).toBe(0);
    capture();
    const srv = await startDevServer({
      cwd: dir,
      renderer: 'vanilla',
      host: '127.0.0.1',
      port: 16_241,
      tls: tlsOptions({ 'ssl-cert': cert, 'ssl-key': key }),
    });
    expect(srv.url).toBe(`https://127.0.0.1:${String(srv.server.port)}/`);
    const res = await fetch(`${srv.url}index.json`, { tls: { rejectUnauthorized: false } });
    expect(res.status).toBe(200);
    await srv.close();
  });
});
