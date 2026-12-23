/** llms.txt: サイトのページの一覧を、AI が読む形で出す（site/llms.ts）。 */
import { describe, expect, test } from 'bun:test';

import { sidebarFromReadme } from '../../site/docs';
import { llmsPages, llmsText } from '../../site/llms';
import { SITE } from '../../site/meta';
import { HELP } from '../../src/cli/cliOptions';

describe('llms.txt', () => {
  const parts = [
    {
      title: 'Soroe',
      sections: sidebarFromReadme(
        '## Start\n- [Install](./start/install.md)\n## API\n- [CLI](./api/cli.md)',
      ),
    },
    {
      title: 'Soroe UI',
      sections: sidebarFromReadme('## Guide\n- [Install](./install.md)', undefined, 'ui/'),
    },
  ];

  test('目次の見出しごとに、Markdown のページへの絶対 URL を並べる', () => {
    expect(llmsText('https://example.com/soroe/alpha/', 'A catalog.', parts)).toBe(
      [
        '# Soroe',
        '',
        '> A catalog.',
        '',
        'Every link below is a page of the documentation as Markdown.',
        '',
        '## Start',
        '',
        '- [Install](https://example.com/soroe/alpha/start/install.md)',
        '',
        '## API',
        '',
        '- [CLI](https://example.com/soroe/alpha/api/cli.md)',
        '',
        '## Soroe UI: Guide',
        '',
        '- [Install](https://example.com/soroe/alpha/ui/install.md)',
        '',
      ].join('\n'),
    );
  });

  test('置くページは、リンクにあるものを 1 回ずつ', () => {
    expect(llmsPages([...parts, ...parts])).toEqual([
      'start/install.md',
      'api/cli.md',
      'ui/install.md',
    ]);
  });

  test('CLI のヘルプが案内する場所と同じ', () => {
    expect(HELP).toContain(`${SITE}llms.txt`);
  });
});
