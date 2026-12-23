/** The command line (`soroe <command>`), `init`, and the paths of the build that print or fail. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { bundlePreview, writePreviewHtml } from '../../src/build/builder';
import { buildStatic } from '../../src/build/static';
import { encodeStories, STORIES_ENV } from '../../src/bundler/devBunfig';
import { cli } from '../../src/cli';
import { init } from '../../src/cli/init';
import { loadConfig } from '../../src/config/config';
import { log } from '../../src/log';
import { entryIds } from '../helpers';

let dir: string;
const out: string[] = [];
const spies: { mockRestore: () => void }[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-cli-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  await Bun.write(join(dir, 'public/robots.txt'), 'User-agent: *');
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** Captures console output (the CLI prints instead of returning). */
function capture(): void {
  out.length = 0;
  for (const method of ['log', 'warn', 'error'] as const) {
    spies.push(
      spyOn(console, method).mockImplementation((...a: unknown[]) => {
        out.push(a.map(String).join(' '));
      }),
    );
  }
}
afterEach(() => {
  for (const s of spies.splice(0)) s.mockRestore();
  process.exitCode = 0;
});

describe('cli', () => {
  test('--help, --version and an unknown command', async () => {
    capture();
    await cli(['--help']);
    expect(out.join('\n')).toContain('Usage');
    await cli(['-v']);
    const manifest = (await Bun.file(join(import.meta.dir, '../../package.json')).json()) as {
      version: string;
    };
    expect(out.at(-1)).toBe(manifest.version);
    await cli(['launch-rockets']);
    expect(process.exitCode).toBe(1);
  });

  test('index prints the story index as JSON', async () => {
    capture();
    await cli(['index', '--cwd', dir, '--renderer', 'vanilla']);
    expect(entryIds(JSON.parse(out.join('\n')))).toEqual(['hello--world']);
  });

  test('test --visual refuses an unknown --missing mode', async () => {
    capture();
    await cli(['test', '--cwd', dir, '--visual', '--missing', 'sometimes']);
    expect(process.exitCode).toBe(1);
    process.exitCode = 0;
    expect(out.join('\n')).toContain('--missing must be one of');
  });

  test('build, then preview the build; preview without a build fails', async () => {
    capture();
    const outDir = join(dir, 'out');
    await cli(['build', '--cwd', dir, '--renderer', 'vanilla', '-o', outDir]);
    expect(out.join('\n')).toContain('built');
    expect(await Bun.file(join(outDir, 'robots.txt')).text()).toBe('User-agent: *');

    await cli(['preview', '--cwd', dir, '-o', join(dir, 'missing')]);
    expect(process.exitCode).toBe(1);
    expect(out.join('\n')).toContain('No build found');
  });

  test('errors in the stories fail the command with the bundler messages', async () => {
    const broken = await mkdtemp(join(tmpdir(), 'soroe-broken-'));
    try {
      await Bun.write(
        join(broken, 'src/Bad.stories.ts'),
        `import { nope } from './does-not-exist';\nexport default { title: 'Bad' };\nexport const A = { render: () => nope };\n`,
      );
      capture();
      await cli(['build', '--cwd', broken, '--renderer', 'vanilla']);
      expect(process.exitCode).toBe(1);
      expect(out.join('\n')).toContain('does-not-exist');
      const config = await loadConfig(broken, { renderer: 'vanilla' });
      await expect(
        bundlePreview(
          config,
          await writePreviewHtml(config, [join(broken, 'src/Bad.stories.ts')]),
          'production',
        ),
      ).rejects.toMatchObject({ name: 'BuildError' });
    } finally {
      await rm(broken, { recursive: true, force: true });
    }
  });

  test('builds without a cache dir (first build, as in CI)', async () => {
    const fresh = await mkdtemp(join(tmpdir(), 'soroe-fresh-'));
    try {
      // node_modules exists (only the cache dir in it is missing), as after `bun install` in CI
      await Bun.write(join(fresh, 'node_modules/dep/package.json'), '{ "name": "dep" }');
      await Bun.write(
        join(fresh, 'src/A.stories.ts'),
        "export default { title: 'A' };\nexport const B = { render: () => 'b' };\n",
      );
      const result = await buildStatic({ cwd: fresh, renderer: 'vanilla', quiet: true });
      expect(result.files).toContain('iframe.html');
    } finally {
      await rm(fresh, { recursive: true, force: true });
    }
  });

  test('a story file that cannot be indexed fails the build', async () => {
    const broken = await mkdtemp(join(tmpdir(), 'soroe-noindex-'));
    try {
      // Two files with the same title and export give the same story id.
      const same = "export default { title: 'Same' };\nexport const A = {};\n";
      await Bun.write(join(broken, 'src/A.stories.ts'), same);
      await Bun.write(join(broken, 'src/B.stories.ts'), same);
      capture();
      await cli(['build', '--cwd', broken, '--renderer', 'vanilla']);
      expect(process.exitCode).toBe(1);
      await cli(['index', '--cwd', broken, '--renderer', 'vanilla']);
      expect(out.join('\n')).toContain('Duplicate id "same--a"');
    } finally {
      await rm(broken, { recursive: true, force: true });
    }
  });

  test('dev starts the dev server and opens the browser', async () => {
    capture();
    // As in the process `soroe dev` restarts (with the generated bunfig): no restart here.
    process.env[STORIES_ENV] = encodeStories(dir, []);
    const spawn = spyOn(Bun, 'spawn').mockImplementation(() => {
      throw new Error('no browser here');
    });
    spies.push(spawn);
    const signals = { before: process.listenerCount('SIGINT') };
    await cli([
      'dev',
      '--cwd',
      dir,
      '--renderer',
      'vanilla',
      '-p',
      '16107',
      '--host',
      '127.0.0.1',
      '--open',
    ]);
    expect(spawn).toHaveBeenCalled();
    expect(out.join('\n')).toContain('could not open a browser');
    const res = await fetch('http://127.0.0.1:16107/index.json');
    expect(res.status).toBe(200);
    // Stop the server the way Ctrl-C would, without exiting the test process.
    const exit = spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    spies.push(exit);
    const listeners = process.listeners('SIGINT').slice(signals.before);
    for (const l of listeners) (l as () => void)();
    await Bun.sleep(50);
    expect(exit).toHaveBeenCalledWith(0);
    Reflect.deleteProperty(process.env, STORIES_ENV);
    for (const l of [...listeners, ...process.listeners('SIGTERM').slice(-1)]) {
      process.off('SIGINT', l);
      process.off('SIGTERM', l);
    }
  });
});

describe('cli: dev with bundler plugins and preview', () => {
  test('dev re-runs itself from the project directory with a bunfig that keeps its plugins', async () => {
    const project = await mkdtemp(join(tmpdir(), 'soroe-plugins-'));
    try {
      await Bun.write(join(project, 'bunfig.toml'), '[serve.static]\nplugins = ["./plugin.ts"]\n');
      const killed: string[] = [];
      let config: string | undefined;
      const spawn = spyOn(Bun, 'spawn').mockImplementation(((
        cmd: string[],
        opts: { cwd: string; env: Record<string, string | undefined> },
      ) => {
        expect(cmd).toContain(project);
        expect(opts.cwd).toBe(project);
        expect(opts.env[STORIES_ENV]).toContain(project);
        config = cmd.find((a) => a.startsWith('--config='))?.slice('--config='.length);
        return {
          kill: (signal: string) => {
            killed.push(signal);
          },
          exited: Promise.resolve(3),
        };
      }) as unknown as typeof Bun.spawn);
      const exit = spyOn(process, 'exit').mockImplementation((() => undefined) as never);
      spies.push(spawn, exit);
      const before = { int: process.listeners('SIGINT'), term: process.listeners('SIGTERM') };
      await cli(['dev', '--cwd', project]);
      expect(exit).toHaveBeenCalledWith(3);
      // The generated bunfig lives in the cache folder: the project's plugin is named by its full path.
      const bunfig = await Bun.file(String(config)).text();
      expect(bunfig).toContain(JSON.stringify(join(project, 'plugin.ts')));
      expect(bunfig).toContain('storyHotPlugin');
      const added = [
        ...process.listeners('SIGINT').filter((l) => !before.int.includes(l)),
        ...process.listeners('SIGTERM').filter((l) => !before.term.includes(l)),
      ];
      for (const l of added) (l as () => void)();
      expect(killed).toEqual(['SIGINT', 'SIGTERM']);
      for (const l of added) {
        process.off('SIGINT', l);
        process.off('SIGTERM', l);
      }
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });

  test('preview serves a finished build', async () => {
    capture();
    const outDir = join(dir, 'preview-out');
    await cli(['build', '--cwd', dir, '--renderer', 'vanilla', '-o', outDir]);
    await cli(['preview', '--cwd', dir, '-o', outDir, '-p', '16190', '--host', '127.0.0.1']);
    expect(out.join('\n')).toContain('serving');
    const res = await fetch('http://127.0.0.1:16190/index.json');
    expect(res.status).toBe(200);
  });
});

describe('init', () => {
  test('creates config, preview and an example story; skips files that exist', async () => {
    const react = await mkdtemp(join(tmpdir(), 'soroe-init-'));
    try {
      await Bun.write(
        join(react, 'package.json'),
        JSON.stringify({ dependencies: { react: '19', 'react-dom': '19' } }),
      );
      // The generated files import '@soroe/soroe' and React, as an installed project would.
      const repo = join(import.meta.dir, '../..');
      await mkdir(join(react, 'node_modules/@soroe'), { recursive: true });
      await Promise.all(
        [
          ['@soroe/soroe', repo],
          ['react', join(repo, 'node_modules/react')],
          ['react-dom', join(repo, 'node_modules/react-dom')],
        ].map(([name = '', target = '']) =>
          symlink(target, join(react, 'node_modules', name), 'dir'),
        ),
      );
      capture();
      await cli(['init', '--cwd', react]);
      expect(await Bun.file(join(react, 'src/stories/Example.stories.tsx')).exists()).toBe(true);
      expect(await Bun.file(join(react, 'soroe.config.ts')).text()).toContain("renderer: 'react'");
      await init(react);
      expect(out.join('\n')).toContain('skip soroe.config.ts (exists)');
      const { index } = await buildStatic({ cwd: react, outDir: join(react, 'out'), quiet: true });
      expect(Object.keys(index.entries)).toContain('example-button--primary');
    } finally {
      await rm(react, { recursive: true, force: true });
    }
  });

  test('vanilla projects get a string-rendering example', async () => {
    const plain = await mkdtemp(join(tmpdir(), 'soroe-init-'));
    try {
      capture();
      await init(plain);
      expect(await Bun.file(join(plain, 'src/stories/Example.stories.ts')).text()).toContain(
        'render:',
      );
    } finally {
      await rm(plain, { recursive: true, force: true });
    }
  });
});

describe('log', () => {
  test('info / warn / error carry the tag', () => {
    capture();
    log.info('i');
    log.warn('w');
    log.error('e');
    expect(out).toHaveLength(3);
    expect(out[0]).toContain('soroe i');
    expect(out[1]).toContain('warn w');
    expect(out[2]).toContain('error e');
  });
});
