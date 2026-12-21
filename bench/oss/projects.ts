// The OSS projects of this suite: where each one's Storybook lives under $WORK and how it builds.
export const DIRS: Record<string, string> = {
  'ark-react': 'ark/packages/react',
  'ark-vue': 'ark/packages/vue',
  'ark-svelte': 'ark/packages/svelte',
  'rac-tw': 'rs/starters/tailwind',
  'rac-docs': 'rs/starters/docs',
  radix: 'radix/apps/storybook',
  swc: 'swc/gen2/packages/swc',
};

export const SB_BUILD: Record<string, string[]> = {
  'ark-react': ['bunx', 'storybook', 'build'],
  'ark-vue': ['bunx', 'storybook', 'build'],
  'ark-svelte': ['bunx', 'storybook', 'build'],
  'rac-tw': ['yarn', 'exec', 'storybook', 'build'],
  'rac-docs': ['yarn', 'exec', 'storybook', 'build'],
  radix: ['pnpm', 'exec', 'storybook', 'build'],
  swc: ['yarn', 'exec', 'storybook', 'build'],
};

export function dirOf(name: string): string {
  const dir = DIRS[name];
  if (dir === undefined)
    throw new Error(`unknown project: ${name} (${Object.keys(DIRS).join(' ')})`);
  return dir;
}
