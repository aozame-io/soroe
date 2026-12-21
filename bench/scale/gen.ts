// Synthetic catalog of N stories for scaling runs (both tools read the same files).
// usage: bun gen.ts <dir> <stories>
// - stories/g<k>/Comp<i>.tsx + Comp<i>.stories.tsx: one component per file, 10 stories each
//   (args, 2 play functions, autodocs tag), 50 files per folder
// - docs/Page<j>.mdx: one MDX page per 20 story files (soroe only; the Storybook setup has no addon-docs)
// - bench.json for lib/bench-dev.cjs (first story + HMR edit in the first component)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, nArg] = process.argv.slice(2);
if (!dir || !nArg) throw new Error('usage: gen.ts <dir> <stories>');
const files = Math.ceil(Number(nArg) / 10);
rmSync(join(dir, 'stories'), { recursive: true, force: true });
rmSync(join(dir, 'docs'), { recursive: true, force: true });
mkdirSync(join(dir, 'docs'), { recursive: true });

const component = (i: number) => `import type { CSSProperties, ReactNode } from 'react';

export type Comp${i}Props = {
  /** Text in the box */
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  count?: number;
  children?: ReactNode;
  onClick?: () => void;
};

const colors = { primary: '#1e6fd9', secondary: '#555', danger: '#c62828' };
const pad = { sm: 4, md: 8, lg: 12 };

export function Comp${i}({ label, variant = 'primary', size = 'md', disabled, count, children, onClick }: Comp${i}Props) {
  const style: CSSProperties = { background: colors[variant], color: '#fff', padding: pad[size], opacity: disabled ? 0.5 : 1, border: 0, borderRadius: 4 };
  return (
    <div className="comp-${i}">
      <button type="button" style={style} disabled={disabled} onClick={onClick} data-testid="btn">
        {label}{count === undefined ? null : <span aria-label="count"> ({count})</span>}
      </button>
      {children}
    </div>
  );
}
`;

const storiesFile = (
  i: number,
  k: number,
) => `import { expect, fn, userEvent, within } from '@soroe/soroe/test';
import { Comp${i} } from './Comp${i}';

/** Comp${i} shows a labelled button. */
const meta = {
  title: 'Gen/G${k}/Comp${i}',
  component: Comp${i},
  tags: ['autodocs'],
  args: { label: 'Comp ${i}', onClick: fn() },
  argTypes: { variant: { control: 'select', options: ['primary', 'secondary', 'danger'] } },
};
export default meta;

export const Primary = {};
export const Secondary = { args: { variant: 'secondary' } };
export const Danger = { args: { variant: 'danger' } };
export const Small = { args: { size: 'sm' } };
export const Large = { args: { size: 'lg' } };
/** Greyed out. */
export const Disabled = { args: { disabled: true } };
export const WithCount = { args: { count: ${i} } };
export const WithChildren = { args: { children: 'More text below the button' } };
export const Clicks = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByTestId('btn'));
    await expect(args.onClick).toHaveBeenCalled();
  },
};
export const ShowsLabel = {
  args: { label: 'Hello ${i}' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Hello ${i}')).toBeTruthy();
  },
};
`;

for (let i = 0; i < files; i++) {
  const k = Math.floor(i / 50);
  const d = join(dir, 'stories', `g${k}`);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, `Comp${i}.tsx`), component(i));
  writeFileSync(join(d, `Comp${i}.stories.tsx`), storiesFile(i, k));
}
for (let j = 0; j < Math.ceil(files / 20); j++) {
  const i = j * 20;
  writeFileSync(
    join(dir, 'docs', `Page${j}.mdx`),
    `import { Meta, Canvas } from '@soroe/soroe/blocks';
import * as Stories from '../stories/g${Math.floor(i / 50)}/Comp${i}.stories';

<Meta title="Guides/Page ${j}" />

# Page ${j}

Some **text** about component ${i}, with a [link](https://example.com) and a list:

- one
- two

<Canvas of={Stories.Primary} />
`,
  );
}
writeFileSync(
  join(dir, 'bench.json'),
  `${JSON.stringify({
    story: 'gen-g0-comp0--primary',
    hmr: {
      file: 'stories/g0/Comp0.tsx',
      find: 'data-testid="btn"',
      insert: 'data-testid="btn" data-hmr="TAG"',
    },
  })}\n`,
);
console.log(`${files} files, ${files * 10} stories, ${Math.ceil(files / 20)} MDX pages`);
