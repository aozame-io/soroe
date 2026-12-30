/**
 * `soroe tools test run`: the stories it picks and its Markdown, against a real headless Chrome
 * (Chrome from BUN_CHROME_PATH or Bun's auto-detection, as for `soroe test`).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { runTools } from '../../src/server/tools/cli';
import { mcpResponse } from '../../src/server/tools/mcp';
import { toolSources } from '../../src/server/tools/sources';
import { testRunner } from '../../src/server/tools/testRun';

const root = await mkdtemp(join(tmpdir(), 'soroe-test-run-'));
afterAll(() => rm(root, { recursive: true, force: true }));

const files: Record<string, string> = {
  'soroe.config.js':
    "export default { renderer: 'vanilla', addons: ['@soroe/addon-a11y'], stories: ['src/**/*.stories.js'] };",
  'src/Runner.stories.js': `
export default { title: 'Runner' };
export const Pass = { render: () => '<button>ok</button>' };
export const RenderError = {
  render: () => {
    throw new Error('render broke');
  },
};
export const AxeError = {
  render: () => '<img src="x.png">',
  parameters: { a11y: { test: 'error' } },
};
export const AxeTodo = { render: () => '<img src="y.png">' };
export const Skipped = { tags: ['!test'], render: () => '' };
`,
  'src/Other.stories.js':
    "export default { title: 'Other' };\nexport const Fine = { render: () => '<p>fine</p>' };",
};

const sh = async (...args: string[]): Promise<void> => {
  const proc = Bun.spawn(args, { cwd: root, stdout: 'ignore', stderr: 'ignore' });
  if ((await proc.exited) !== 0) throw new Error(`${args.join(' ')} failed`);
};

beforeAll(async () => {
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  // The a11y checks come from @soroe/addon-a11y, linked to the workspace package
  await mkdir(join(root, 'node_modules/@soroe'), { recursive: true });
  await symlink(
    join(import.meta.dir, '../../packages/addon-a11y'),
    join(root, 'node_modules/@soroe/addon-a11y'),
  );
  await Bun.write(join(root, '.gitignore'), 'node_modules\n.out\n');
  await sh('git', 'init', '-q', '-b', 'main');
  await sh('git', 'add', '.');
  await sh('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'init');
});

let calls = 0;
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(root, '.out', `${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', root, '-o', output]);
  const text = await Bun.file(output).text();
  return { code, out: text.trimEnd() };
}

const A11Y_GUIDANCE =
  'Accessibility violations: fix only what your change caused, and report the rest. For visual ones such as color contrast, ask before changing the design.';

describe('test run (headless Chrome)', () => {
  test('a file: passing and failing stories, a11y violations and the result', async () => {
    const { code, out } = await tools('test', 'run', 'runner');
    expect(code).toBe(1);
    expect(out).toBe(
      [
        '## Passing Stories',
        '',
        '- runner--pass',
        '- runner--axe-todo',
        '',
        '## Failing Stories',
        '',
        '### runner--render-error',
        '',
        'render broke',
        '',
        'at src/Runner.stories.js:6',
        '',
        '### runner--axe-error',
        '',
        'The accessibility check failed; see Accessibility Violations below.',
        '',
        '## Accessibility Violations',
        '',
        '### runner--axe-error - image-alt',
        '',
        'Images must have alternative text',
        '',
        '#### Affected Elements',
        '- **Impact**: critical',
        '  **Element**: <img src="x.png">',
        '',
        '### runner--axe-todo - image-alt',
        '',
        'Images must have alternative text',
        '',
        '#### Affected Elements',
        '- **Impact**: critical',
        '  **Element**: <img src="y.png">',
        '',
        '## Result',
        '',
        '1 story file matches `runner`: selected 4 stories.',
        'Failed: 1 component test failed, 1 accessibility check failed.',
        'Accessibility: 3 stories checked; 1 without violations; 1 with violations reported as warnings, which do not fail the run; 1 failing the run. Stories with a failing component test get no accessibility result.',
        A11Y_GUIDANCE,
      ].join('\n'),
    );
  }, 60_000);

  test('a11y false leaves the checks out; stories by id, with ids that match nothing', async () => {
    const skipped = await tools('test', 'run', 'Runner.stories', '--a11y', 'false');
    expect(skipped.code).toBe(1);
    expect(skipped.out).toContain('- runner--axe-error\n');
    expect(skipped.out).not.toContain('## Accessibility Violations');
    expect(skipped.out).toEndWith(
      'Failed: 1 component test failed.\nAccessibility: skipped (a11y: false).',
    );
    const wrong = await tools('test', 'run', '--stories', '[{"storyId":"other--fine"},{"nope":1}]');
    expect(wrong.code).toBe(1);
    expect(wrong.out).toContain('- `stories[1]`: expected "storyId"');
    const byId = await tools(
      'test',
      'run',
      '--stories',
      '[{"storyId":"other--fine"},{"storyId":"other--fin"}]',
    );
    expect(byId.code).toBe(1);
    expect(byId.out).toBe(
      [
        '## Passing Stories',
        '',
        '- other--fine',
        '',
        '## Result',
        '',
        'No story found for story ID "other--fin". Did you mean "other--fine"?',
        'Failed: 1 argument not used; 1 component test passed.',
        'Accessibility: 1 story checked, no violations.',
      ].join('\n'),
    );
  }, 60_000);

  test('changed: the story files of the changed stories, or why none ran', async () => {
    const none = await tools('test', 'run', '--changed');
    expect(none).toEqual({
      code: 0,
      out: 'No stories changed, so no tests ran.\nTo test more, pass a ref (`--changed main`) or story files.',
    });
    await Bun.write(
      join(root, 'src/Other.stories.js'),
      `${files['src/Other.stories.js'] ?? ''}\nexport const More = { render: () => '<p>more</p>' };`,
    );
    try {
      const changed = await tools('test', 'run', '--changed', 'main');
      expect(changed.code).toBe(0);
      expect(changed.out).toEndWith(
        [
          '## Result',
          '',
          '1 changed story since `main`: selected 2 stories.',
          'Passed: 2 component tests passed.',
          'Accessibility: 2 stories checked, no violations.',
        ].join('\n'),
      );
      const both = await tools('test', 'run', 'runner', '--changed', 'true');
      expect(both).toEqual({
        code: 0,
        out: 'No story files found for `runner`, so no tests ran.',
      });
    } finally {
      await sh('git', 'checkout', '--', 'src/Other.stories.js');
    }
    const badRef = await tools('test', 'run', '--changed', 'no-such-ref');
    expect(badRef.code).toBe(1);
    expect(badRef.out).toStartWith('Error: ');
  }, 60_000);
});

describe('test run without a browser', () => {
  const real = testRunner.run;
  afterAll(() => {
    testRunner.run = real;
  });

  test('argument mistakes and a runner that fails', async () => {
    const line = await tools('test', 'run', 'Runner.stories.js:12');
    expect(line).toEqual({
      code: 1,
      out: '`files`: a line number after a file is not supported. To test one story, pass it in stories.',
    });
    const empty = await tools('test', 'run', '--files', '[""]');
    expect(empty.out).toBe('`files`: an empty entry would match every story file.');
    const blank = await tools('test', 'run', '--input', '{"changed":""}');
    expect(blank.out).toBe('`changed`: pass true or a git ref, not an empty string.');
    testRunner.run = () => Promise.reject(new Error('no Chrome'));
    expect(await tools('test', 'run')).toEqual({ code: 1, out: 'Error: no Chrome' });
    testRunner.run = real;
  });

  test('selections that run nothing', async () => {
    const given = await tools('test', 'run', '--stories', '[]');
    expect(given.out).toBe('No stories were given, so no tests ran.');
    const outside = await tools(
      'test',
      'run',
      'other',
      '--stories',
      '[{"storyId":"runner--pass"}]',
    );
    expect(outside.out).toBe(
      'None of the given story IDs is in the matched story files, so no tests ran.',
    );
    const nope = await tools('test', 'run', 'nope');
    expect(nope.out).toBe(
      'No stories found matching the provided input.\n\nNo story files found for `nope`.',
    );
    const ids = await tools(
      'test',
      'run',
      '--changed',
      '--stories',
      '[{"storyId":"runner--pass"}]',
    );
    expect(ids.out).toBe(
      'No stories changed, so no tests ran.\nTo test more, pass a ref (`--changed main`) or story files.',
    );
  });

  test('a story file with a syntax error is named, not called missing', async () => {
    const broken = join(root, 'src/Broken.stories.js');
    await Bun.write(broken, "export default { title: 'Broken' ");
    try {
      const { out, code } = await tools('test', 'run', 'Broken');
      expect(code).toBe(1);
      expect(out).toContain('These story files could not be read, so their stories are missing:');
      // With the line and column of the error
      expect(out).toMatch(/- src\/Broken\.stories\.js:1:\d+: /u);
    } finally {
      await rm(broken);
    }
  });

  test('the dev MCP endpoint lists and runs it', async () => {
    const sources = toolSources(async () => {
      const config = await loadConfig(root);
      const { index } = await buildIndex(config);
      return { config, index };
    });
    const rpc = async (method: string, params: unknown): Promise<unknown> => {
      const req = new Request('http://x/mcp', {
        method: 'POST',
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      const res = await mcpResponse(req, sources);
      return res.json();
    };
    const listed = JSON.stringify(await rpc('tools/list', {}));
    expect(listed).toContain('"name":"test-run"');
    expect(listed).toContain('"changed":{"type":["boolean","string"]');
    const called = await rpc('tools/call', {
      name: 'test-run',
      arguments: { changed: true, files: ['other'] },
    });
    expect(called).toMatchObject({
      result: {
        content: [
          {
            text: 'No stories changed, so no tests ran.\nTo test more, pass a ref (`changed: "main"`).',
          },
        ],
      },
    });
  });
});
