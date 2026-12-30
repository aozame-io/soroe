import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { formatTestRun, isFailedRun } from '../../src/server/tools/testFormat';

describe('formatTestRun', () => {
  const opts = { a11y: true, a11yEnabled: false, argument: (cli: string) => cli };
  const result = {
    componentTestStatuses: [],
    a11yStatuses: [],
    componentTestCount: { success: 0, error: 0 },
    a11yCount: { success: 0, warning: 0, error: 0 },
    a11yReports: {},
    consoleOutput: [],
    storyIds: [],
  };

  test('a run with no tests, without the a11y addon', () => {
    expect(formatTestRun({ status: 'completed', result }, opts)).toBe(
      '## Result\n\nNo component tests ran.\nAccessibility: not checked (@soroe/addon-a11y is not in `addons`).',
    );
  });

  test('changed config files, and a failure without details', () => {
    const data = {
      status: 'completed' as const,
      result: {
        ...result,
        componentTestStatuses: [{ storyId: 'a--b', value: 'failed' as const, description: '' }],
        componentTestCount: { success: 0, error: 1 },
      },
      selection: { changed: { storyCount: 1, changedConfigFiles: ['.soroe/preview.ts'] } },
    };
    expect(formatTestRun(data, { ...opts, a11yEnabled: true })).toBe(
      [
        '## Failing Stories',
        '',
        '### a--b',
        '',
        'No failure details available.',
        '',
        '## Result',
        '',
        'Changed config files, which can affect every story: `.soroe/preview.ts`.',
        'Failed: 1 component test failed.',
        'Accessibility: not checked. Stories with a failing component test get no accessibility result.',
      ].join('\n'),
    );
    expect(isFailedRun(data, true)).toBe(true);
  });

  test('nothing changed since a ref, with files given', () => {
    const data = {
      status: 'no-stories' as const,
      notFoundMessages: [],
      selection: {
        files: { filters: [join(process.cwd(), 'src/x')], storyFileCount: 2 },
        changed: { storyCount: 3, since: 'main', changedConfigFiles: [] },
      },
    };
    expect(formatTestRun(data, opts)).toBe(
      'None of the selected stories changed since `main`, so no tests ran.',
    );
    expect(isFailedRun(data, true)).toBe(false);
  });
});
