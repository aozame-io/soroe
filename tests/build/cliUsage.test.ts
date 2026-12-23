/** A wrong option is said in one line, without a stack trace; anything else keeps its trace. */
import { afterEach, expect, spyOn, test } from 'bun:test';

import { cli } from '../../src/cli';

afterEach(() => {
  process.exitCode = 0;
});

async function said(args: string[]): Promise<string> {
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    await cli(args);
    return error.mock.calls.map((call) => call.join(' ')).join('\n');
  } finally {
    error.mockRestore();
  }
}

test.each([
  [['test', '--shard', '0/3'], '--shard takes'],
  [['test', '--maxWorkers', 'abc'], '--maxWorkers takes'],
  [['build', '--no-such-option'], '--no-such-option'],
  [['test', '--changed', 'no-such-ref-here'], 'write the filter first'],
  [['dev', '--prot', '3'], "Unknown option '--prot'. Did you mean `--port`?"],
  [['test', '--max-workers=3'], 'Did you mean `--maxWorkers`?'],
  [
    ['build', '--outdir', 'x'],
    "Unknown option '--outdir'. The output folder is `-o, --out <dir>`.",
  ],
  [['test', '--missing'], "'--missing <value>' argument missing"],
  [['bulid'], "Unknown command 'bulid'. Did you mean `soroe build`?"],
  [['serve'], 'The dev server is `soroe dev`'],
  [['figma'], 'The Figma command is `soroe figma pull`'],
  [['figma', 'push'], 'The Figma command is `soroe figma pull`'],
  [
    ['launch-rockets'],
    'The commands are dev, build, preview, index, init, figma, test, tools, mcp, skills.',
  ],
  [['--cwd', '.', 'tools', 'docs', 'list'], 'Write the command first: soroe tools'],
])('soroe %p names the mistake and points at the help', async (args, text) => {
  const lines = await said(args);
  expect(lines).toContain(text);
  expect(lines).toContain('soroe --help');
  expect(lines).not.toMatch(/\n\s+at /u);
  expect(process.exitCode).toBe(1);
});

test('an unknown command is answered in two lines, not with the whole help', async () => {
  const lines = await said(['storybook']);
  expect(lines.split('\n')).toHaveLength(2);
});
