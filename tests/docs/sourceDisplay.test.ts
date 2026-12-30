/** What the Code tab and docs "Show code" display: `parameters.docs.source` and the story's own source. */
import { describe, expect, spyOn, test } from 'bun:test';

import type { IndexEntry, RendererModule } from '../../src/shared/types';
import { prepareStory } from '../../src/story/run/compose';
import { sourceFor } from '../../src/ui/preview/source';

const renderer = { sourceSnippet: () => '<Button label="Hi" />' } as unknown as RendererModule;
const plain = {} as unknown as RendererModule;

function story(source: Record<string, unknown> = {}, raw: Record<string, unknown> = {}) {
  return prepareStory('Primary', { ...raw, parameters: { docs: { source } } }, { title: 'Button' });
}
/** The code shown, or undefined. */
async function shown(...a: Parameters<typeof sourceFor>): Promise<string | undefined> {
  const info = await sourceFor(...a);
  return info?.code;
}
const entry = (source?: string) => ({ id: 'button--primary', source }) as unknown as IndexEntry;

describe('sourceFor', () => {
  test('auto: the generated snippet, unless the story has its own render', async () => {
    expect(await sourceFor(story(), entry('{ args: {} }'), {}, renderer)).toEqual({
      code: '<Button label="Hi" />',
      language: 'tsx',
    });
    const custom = '  {\n    render: (args) => <Button {...args} />,\n  }';
    expect(await shown(story(), entry(custom), {}, renderer)).toBe(
      '{\n  render: (args) => <Button {...args} />,\n}',
    );
    expect(await sourceFor(story(), entry(), {}, plain)).toBeUndefined();
  });

  test('type, code, language and format', async () => {
    const src = '  {\n    args: {},\n  }';
    expect(await shown(story({ type: 'code' }), entry(src), {}, renderer)).toBe(
      '{\n  args: {},\n}',
    );
    expect(await shown(story({ type: 'code' }), entry(), {}, renderer)).toBe(
      '<Button label="Hi" />',
    );
    expect(await shown(story({ type: 'dynamic' }), entry(src), {}, plain)).toBe(
      '{\n  args: {},\n}',
    );
    expect(
      await sourceFor(
        story({ code: '  a {}', language: 'css', format: false }),
        entry(),
        {},
        plain,
      ),
    ).toEqual({ code: '  a {}', language: 'css' });
  });

  test('transform (sync or async) gets the story context; a throwing one is ignored', async () => {
    const seen: unknown[] = [];
    const transform = async (code: string, context: { name: string }) => {
      seen.push(context.name);
      return `// ${context.name}\n${code}`;
    };
    expect(await shown(story({ transform }), entry(), { a: 1 }, renderer)).toBe(
      '// Primary\n<Button label="Hi" />',
    );
    expect(seen).toEqual(['Primary']);
    expect(await shown(story({ transform: () => 42 }), entry(), {}, renderer)).toBe(
      '<Button label="Hi" />',
    );
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = () => {
      throw new Error('boom');
    };
    expect(await shown(story({ transform: broken }), entry(), {}, renderer)).toBe(
      '<Button label="Hi" />',
    );
    expect(quiet).toHaveBeenCalled();
    quiet.mockRestore();
  });
});
