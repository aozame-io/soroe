#!/usr/bin/env bun
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { BuildError, VERSION } from './builder';
import { loadConfig } from './config';
import { buildIndex } from './indexer';
import { log } from './log';

const HELP = `
${log.bold('web-catalog')} ${log.dim(`v${VERSION}`)} — Bun-native UI component catalog

${log.bold('Usage')}
  web-catalog <command> [options]

${log.bold('Commands')}
  dev          Start the dev server with live reload (default)
  build        Build a static catalog into --out (default: catalog-static)
  preview      Serve a built static catalog
  index        Print the story index as JSON
  init         Create a config, preview file and an example story

${log.bold('Options')}
  --cwd <dir>        Project root (default: current directory)
  -p, --port <n>     Port for dev/preview (default: 6006)
  --host <host>      Hostname to bind (default: localhost)
  -o, --out <dir>    Output directory for build
  --renderer <name>  react | vanilla | path to a renderer module
  --open             Open the browser after start
  -h, --help         Show help
  -v, --version      Show version
`;

async function main() {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
      cwd: { type: 'string' },
      port: { type: 'string', short: 'p' },
      host: { type: 'string' },
      out: { type: 'string', short: 'o' },
      renderer: { type: 'string' },
      open: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.help) {  console.log(HELP);; return; }
  if (values.version) {  console.log(VERSION);; return; }

  const command = positionals[0] ?? 'dev';
  const cwd = resolve(values.cwd ?? process.cwd());
  const port = values.port ? Number(values.port) : undefined;
  const overrides = { port, renderer: values.renderer, outDir: values.out };

  switch (command) {
    case 'dev': {
      const { startDevServer } = await import('./server');
      const srv = await startDevServer({ cwd, host: values.host, ...overrides });
      if (values.open) openBrowser(srv.url);
      const stop = async () => {
        await srv.close();
        process.exit(0);
      };
      process.on('SIGINT', stop);
      process.on('SIGTERM', stop);
      break;
    }
    case 'build': {
      const { buildStatic } = await import('./static');
      await buildStatic({ cwd, ...overrides });
      break;
    }
    case 'preview': {
      const config = await loadConfig(cwd, overrides);
      const root = config.outDir;
      if (!existsSync(join(root, 'index.html')))
        throw new Error(`No build found in ${root}. Run "web-catalog build" first.`);
      const server = Bun.serve({
        port: config.port,
        hostname: values.host ?? 'localhost',
        async fetch(req) {
          const path = decodeURIComponent(new URL(req.url).pathname);
          const full = resolve(root, `.${  path.endsWith('/') ? path + 'index.html' : path}`);
          if (full !== root && !full.startsWith(root + sep))
            return new Response('Forbidden', { status: 403 });
          const file = Bun.file(full);
          return (await file.exists())
            ? new Response(file)
            : new Response('Not found', { status: 404 });
        },
      });
      log.info(`serving ${root} at ${log.bold(`http://${server.hostname}:${server.port}/`)}`);
      if (values.open) openBrowser(`http://${server.hostname}:${server.port}/`);
      break;
    }
    case 'index': {
      const config = await loadConfig(cwd, overrides);
      const { index, errors } = await buildIndex(config);
      for (const e of errors) log.warn(e);
      console.log(JSON.stringify(index, null, 2));
      break;
    }
    case 'init': {
      await init(cwd);
      break;
    }
    default: {
      console.log(HELP);
      process.exit(1);
    }
  }
}

async function init(cwd: string) {
  const config = await loadConfig(cwd);
  const isReact = config.renderer === 'react';
  const ext = isReact ? 'tsx' : 'ts';
  const files: Record<string, string> = {
    'web-catalog.config.ts': `import { defineConfig } from 'web-catalog';

export default defineConfig({
  stories: ['src/**/*.stories.{ts,tsx,js,jsx}'],
  renderer: '${config.renderer}',
  title: 'My Catalog',
});
`,
    '.web-catalog/preview.ts': `import type { Preview } from 'web-catalog';

const preview: Preview = {
  parameters: {
    layout: 'centered',
  },
};

export default preview;
`,
    [`src/stories/Example.stories.${ext}`]: isReact
      ? `import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

function Button({ label, primary = false, onClick }: { label: string; primary?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} style={{ padding: '8px 16px', borderRadius: 6, border: 0, background: primary ? '#5b5bd6' : '#e3e6ea', color: primary ? '#fff' : '#1d2330' }}>
      {label}
    </button>
  );
}

const meta = {
  title: 'Example/Button',
  component: Button,
  args: { label: 'Button', onClick: fn() },
} satisfies Meta<typeof Button>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
`
      : `import type { Meta, StoryObj } from 'web-catalog';

type Args = { label: string; primary: boolean };

const meta: Meta<Args> = {
  title: 'Example/Button',
  render: ({ label, primary }) => \`<button style="padding:8px 16px;border-radius:6px;border:0;background:\${primary ? '#5b5bd6' : '#e3e6ea'};color:\${primary ? '#fff' : '#1d2330'}">\${label}</button>\`,
  args: { label: 'Button', primary: false },
};
export default meta;

export const Primary: StoryObj<Args> = { args: { primary: true } };
export const Secondary: StoryObj<Args> = {};
`,
  };
  for (const [rel, content] of Object.entries(files)) {
    const full = join(cwd, rel);
    if (existsSync(full)) {
      log.warn(`skip ${rel} (exists)`);
      continue;
    }
    await mkdir(join(full, '..'), { recursive: true });
    await Bun.write(full, content);
    log.info(`created ${rel}`);
  }
  log.info(`done. Run ${log.bold('bunx web-catalog dev')}`);
}

function openBrowser(url: string) {
  const cmd =
    process.platform === 'darwin'
      ? ['open', url]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', url]
        : ['xdg-open', url];
  try {
    Bun.spawn(cmd, { stdout: 'ignore', stderr: 'ignore' });
  } catch {}
}

main().catch((error) => {
  if (error instanceof BuildError) log.error(error.messages.join('\n'));
  else log.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exit(1);
});
