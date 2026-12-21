/** `web-catalog init`: scaffolds a config, a preview file and an example story. */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { loadConfig } from './config';
import { log } from './log';

export async function init(cwd: string): Promise<void> {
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
  tags: ['autodocs'],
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
  tags: ['autodocs'],
  render: ({ label, primary }) => \`<button style="padding:8px 16px;border-radius:6px;border:0;background:\${primary ? '#5b5bd6' : '#e3e6ea'};color:\${primary ? '#fff' : '#1d2330'}">\${label}</button>\`,
  args: { label: 'Button', primary: false },
};
export default meta;

export const Primary: StoryObj<Args> = { args: { primary: true } };
export const Secondary: StoryObj<Args> = {};
`,
  };
  await Promise.all(
    Object.entries(files).map(async ([rel, content]) => {
      const file = Bun.file(join(cwd, rel));
      if (await file.exists()) {
        log.warn(`skip ${rel} (exists)`);
        return;
      }
      await mkdir(join(cwd, rel, '..'), { recursive: true });
      await Bun.write(file, content);
      log.info(`created ${rel}`);
    }),
  );
  log.info(`done. Run ${log.bold('bunx web-catalog dev')}`);
}
