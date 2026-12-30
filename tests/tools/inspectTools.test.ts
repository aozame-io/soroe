/**
 * `soroe tools inspect dom / a11y-tree / screenshot` against a real headless Chrome (Chrome from
 * BUN_CHROME_PATH or Bun's auto-detection, as for `soroe test`).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { runTools } from '../../src/server/tools/cli';
import { AxTree, formatAxTree } from '../../src/server/tools/inspectPage';
import { mcpResponse } from '../../src/server/tools/mcp';
import { toolSources } from '../../src/server/tools/sources';
import { read } from '../../src/shared/model/read';
import { pick } from '../support/helpers';

const root = await mkdtemp(join(tmpdir(), 'soroe-inspect-'));
afterAll(() => rm(root, { recursive: true, force: true }));

const STORIES = `
export default {
  title: 'Form',
  tags: ['autodocs'],
  args: { label: 'Email' },
  render: ({ label, disabled }) =>
    \`<form><label for="e">\${label}</label><input id="e" type="email"\${disabled ? ' disabled' : ''}>
      <button type="submit">Send</button></form>\`,
};
export const Empty = {};
export const Typed = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'a@b.c');
  },
};
export const Dialog = {
  render: () => {
    const d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Hello');
    d.textContent = 'Hi';
    document.body.append(d);
    return '<p>with a dialog</p>';
  },
};
export const Globals = {
  render: (args, { globals }) => \`<p>\${globals.theme ?? 'no theme'}</p>\`,
};
export const Broken = {
  render: () => {
    throw new Error('render broke');
  },
};
`;

beforeAll(async () => {
  await Bun.write(join(root, 'soroe.config.js'), "export default { renderer: 'vanilla' };\n");
  await Bun.write(join(root, 'src/Form.stories.js'), STORIES);
});

let calls = 0;
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(root, '.out', `${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', root, '-o', output]);
  const text = await Bun.file(output).text();
  return { code, out: text.trimEnd() };
}

describe('inspect (headless Chrome)', () => {
  test('dom: the HTML after play, field values as typed, with what went into <body>', async () => {
    const typed = await tools('inspect', 'dom', '--storyId', 'form--typed');
    expect(typed).toEqual({
      code: 0,
      out: [
        '# Form / Typed (`form--typed`)',
        '',
        'Rendered; the play function passed.',
        '',
        '```html',
        '<form>',
        '  <label for="e">Email</label>',
        '  <input id="e" type="email" value="a@b.c">',
        '  <button type="submit">Send</button>',
        '</form>',
        '```',
      ].join('\n'),
    });
    const dialog = await tools('inspect', 'dom', '--storyId', 'form--dialog');
    expect(dialog.out).toEndWith(
      '```html\n<p>with a dialog</p>\n<div role="dialog" aria-label="Hello">Hi</div>\n```',
    );
    const themed = await tools(
      'inspect',
      'dom',
      '--storyId',
      'form--globals',
      '--globals',
      '{"theme":"dark"}',
    );
    expect(themed.out).toEndWith('```html\n<p>dark</p>\n```');
    const broken = await tools('inspect', 'dom', '--storyId', 'form--broken');
    expect(broken.out).toBe(
      '# Form / Broken (`form--broken`)\n\n**The story failed:** render broke\n\nThe story put no HTML on the page.',
    );
  }, 60_000);

  test('a11y-tree: roles, names and states, with args on top of the story', async () => {
    const { code, out } = await tools(
      'inspect',
      'a11y-tree',
      '--storyId',
      'form--empty',
      '--args',
      '{"disabled":true,"label":"Mail"}',
    );
    expect(code).toBe(0);
    expect(out).toBe(
      [
        '# Form / Empty (`form--empty`)',
        '',
        'Rendered.',
        '',
        '```',
        '- form',
        '  - text "Mail"',
        '  - textbox "Mail" [disabled]',
        '  - button "Send"',
        '```',
      ].join('\n'),
    );
  }, 60_000);

  test('screenshot: a PNG file on the command line, an image over MCP', async () => {
    const { code, out } = await tools(
      'inspect',
      'screenshot',
      '--storyId',
      'form--empty',
      '--viewport',
      '400x300',
      '--path',
      'shots/empty.png',
    );
    expect(code).toBe(0);
    expect(out).toMatch(
      /Screenshot of the story \(\d+×\d+ px\)\. Saved to `.*shots\/empty\.png`\.$/u,
    );
    const png = await Bun.file(join(root, 'shots/empty.png')).bytes();
    expect(png.slice(1, 4)).toEqual(new Uint8Array([0x50, 0x4e, 0x47]));

    const sources = toolSources(async () => {
      const config = await loadConfig(root);
      const { index } = await buildIndex(config);
      return { config, index };
    });
    const req = new Request('http://x/mcp', {
      method: 'POST',
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'inspect-screenshot', arguments: { storyId: 'form--empty' } },
      }),
    });
    const res = await mcpResponse(req, sources);
    const content = pick(await res.json(), 'result', 'content');
    expect(Array.isArray(content) ? content.map((c) => pick(c, 'type')) : []).toEqual([
      'text',
      'image',
    ]);
    const text = Array.isArray(content) ? String(pick(content[0], 'text')) : '';
    expect(text).not.toContain('Saved to');
  }, 60_000);

  test('a width alone is a viewport; what is no size is refused', async () => {
    const at = ['inspect', 'screenshot', '--storyId', 'form--empty', '--json', '--viewport'];
    const narrow = await tools(...at, '320');
    expect(narrow.code).toBe(0);
    const width = Number(pick(JSON.parse(narrow.out), 'width'));
    expect(width).toBeGreaterThan(0);
    expect(width).toBeLessThanOrEqual(320);
    const wrong = await tools(...at, 'wide');
    expect(wrong.code).toBe(1);
    expect(wrong.out).toContain('- `viewport`: expected a size such as `375x667`');
  }, 60_000);

  test('screenshot over MCP: `path` stays inside the project', async () => {
    const config = await loadConfig(root, { renderer: 'vanilla' });
    const { index } = await buildIndex(config);
    const sources = toolSources(() => Promise.resolve({ config, index }));
    const outside = join(tmpdir(), `soroe-outside-${String(Date.now())}.png`);
    // oxlint-disable-next-line no-restricted-syntax -- ブラウザーは 1 つずつ
    for (const path of [
      outside,
      '../outside.png',
      'shots/../../outside.png',
      '.',
      'src/Form.stories.js',
      'soroe.config.js',
    ]) {
      const req = new Request('http://x/mcp', {
        method: 'POST',
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'inspect-screenshot', arguments: { storyId: 'form--empty', path } },
        }),
      });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const res = await mcpResponse(req, sources);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const result = pick(await res.json(), 'result');
      expect([path, pick(result, 'isError')]).toEqual([path, true]);
      expect(JSON.stringify(result)).toContain('inside the project');
    }
    expect(await Bun.file(outside).exists()).toBe(false);
    expect(await Bun.file(join(root, 'src/Form.stories.js')).text()).toBe(STORIES);
    expect(await Bun.file(join(root, '../outside.png')).exists()).toBe(false);
  }, 60_000);

  test('a story that does not exist, or a docs page', async () => {
    expect(await tools('inspect', 'dom', '--storyId', 'form--emty')).toEqual({
      code: 1,
      out: 'No story found for story ID "form--emty". Did you mean "form--empty", "form--typed", "form--dialog"?',
    });
    expect(await tools('inspect', 'dom', '--storyId', 'form--docs')).toEqual({
      code: 1,
      out: '`form--docs` is a docs page, not a story.',
    });
  });
});

test('formatAxTree: values, states and nameless groups', () => {
  const nodes = [
    { nodeId: '1', role: { value: 'RootWebArea' }, childIds: ['2', '9'] },
    { nodeId: '2', role: { value: 'generic' }, childIds: ['3', '4', '5'] },
    {
      nodeId: '3',
      role: { value: 'slider' },
      name: { value: 'Volume' },
      value: { value: 30 },
      properties: [
        { name: 'disabled', value: { value: false } },
        { name: 'required', value: { value: 'true' } },
      ],
    },
    {
      nodeId: '4',
      role: { value: 'checkbox' },
      name: { value: 'Agree' },
      properties: [{ name: 'checked', value: { value: 'mixed' } }],
      childIds: ['6'],
    },
    { nodeId: '5', ignored: true, role: { value: 'button' }, childIds: ['7'] },
    { nodeId: '6', role: { value: 'StaticText' }, name: { value: 'Agree' } },
    { nodeId: '7', role: { value: 'StaticText' }, name: { value: '  spaced   out ' } },
  ];
  expect(formatAxTree(read(AxTree, { nodes })?.nodes ?? [])).toBe(
    [
      '- slider "Volume" [required]: "30"',
      '- checkbox "Agree" [checked=mixed]',
      '- text "spaced out"',
    ].join('\n'),
  );
  expect(formatAxTree([])).toBe('');
});
