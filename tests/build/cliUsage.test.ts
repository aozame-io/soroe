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
])('soroe %p names the mistake and points at the help', async (args, text) => {
  const lines = await said(args);
  expect(lines).toContain(text);
  expect(lines).toContain('soroe --help');
  expect(lines).not.toMatch(/\n\s+at /u);
  expect(process.exitCode).toBe(1);
});
