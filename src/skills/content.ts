/**
 * The agent skills soroe serves (`soroe skills <id>`): instructions for coding agents, written for
 * this project (its preview file, TypeScript or not, MSW or not). Same skill ids and purpose as
 * Storybook 11's `storybook skills`, in soroe's own words and commands.
 */
import { dirname, join, relative } from 'node:path';

import { setupText } from './setup';
import { uiReview } from './uiReview';

export const SKILL_IDS = [
  'component-docs',
  'write-stories',
  'test-stories',
  'ui-review',
  'setup',
] as const;
export type SkillId = (typeof SKILL_IDS)[number];

/** One line per skill: shown by `soroe skills --help` and as the description of its SKILL.md. */
export const SKILL_BLURBS: Record<SkillId, string> = {
  'component-docs':
    "Look up the catalog's components, with their props and usage examples, to reuse them instead of building duplicates, or to answer a question about a component's props, API or usage.",
  'write-stories':
    'How to write the stories of a component in this project: imports, play functions and mocks.',
  'test-stories': 'Run the story tests, with their accessibility checks.',
  'ui-review':
    'When the person asks for a review, or to see components, stories or their states: find the stories and create a review that shows them.',
  setup: "Set up the catalog for this project's real components and write their first stories.",
};

/** What the skills need to know about the project. */
export type SkillInputs = {
  /** The preview file, relative to the project (`.soroe/preview.ts`), if there is one. */
  previewFile: string | undefined;
  /** The preview file uses `definePreview` (CSF Factories). */
  csfFactories: boolean;
  typescript: boolean;
  /** The project has the msw addon: the bundled one, or `msw-storybook-addon` installed. */
  msw: boolean;
  /** Name the tools of the dev server's `/mcp` endpoint instead of commands (`--mcp`). */
  mcp: boolean;
  renderer: string;
  /** soroe's own version. */
  version: string;
  /** The addons of the config. */
  addons: string[];
  packageManager: 'bun' | 'npm' | 'pnpm' | 'yarn';
};

export const isSkillId = (value: string): value is SkillId => SKILL_IDS.some((id) => id === value);

const TOOLS = 'bunx soroe tools';
const TYPE_CHECK =
  'if the project uses TypeScript, also run its type check, which finds props that do not exist.';

function componentDocsMcp(): string {
  return `# Component docs of the catalog

The tools named here are tools of the soroe dev server's MCP endpoint (\`/mcp\`). Some tools return what to do next; follow that too.

- \`docs-list\`: every component and docs page, with its id
- \`docs-show\` with an \`id\`: props and usage examples of one entry
- \`docs-show-story\` with a \`storyId\`: the code of a story that \`docs-show\` only lists

Before you edit any file, call \`docs-list\` once and read its result. Then call \`docs-show\` with an id from that result for every listed component your change uses (also one you only add, such as a button) and for each one you are asked about. Never make up an id. Reuse a component that exists instead of writing a new one that does the same. Use only the props that \`docs-show\` documents, never one you assume from a name or from another library. Call \`docs-show\` once per id and read its whole result: the props often come after long examples. Answer questions about props, API and usage from these tools; read source files or \`node_modules\` only when they return nothing that helps.`;
}

function componentDocs(): string {
  return `# Component docs of the catalog

Some commands print what to do next; follow that too. Add \`--help\` to a command only when a call fails.

\`\`\`sh
${TOOLS} docs list                          # every component and docs page, with its id
${TOOLS} docs show --id <id>                # props and usage examples of one entry
${TOOLS} docs show-story --storyId <id>     # the code of a story that docs show only lists
\`\`\`

Before you edit any file, run \`docs list\` once and read what it prints. Then run \`docs show\` with an id from that list for every listed component your change uses (also one you only add, such as a button) and for each one you are asked about. Never make up an id. Reuse a component that exists instead of writing a new one that does the same. Use only the props that \`docs show\` documents, never one you assume from a name or from another library. Run \`docs show\` once per id, each in a command of its own, and read all of its output without \`head\` or \`tail\`: the props often come after long examples. Answer questions about props, API and usage from these commands; read source files or \`node_modules\` only when they print nothing that helps.`;
}

function writeStories(inputs: SkillInputs): string {
  const preview = inputs.previewFile ?? 'the preview file';
  const imports = inputs.csfFactories
    ? `Because \`${preview}\` uses \`definePreview\`, write stories with CSF Factories: import the preview (\`import preview from '../.soroe/preview'\`, the path to that file), then \`const meta = preview.meta({ component: Button })\` and \`export const Primary = meta.story({ args: { ... } })\`. Do not import \`Meta\` or \`StoryObj\`.`
    : inputs.typescript
      ? 'Import the types `Meta` and `StoryObj` from `@soroe/soroe`, end the meta with `satisfies Meta<typeof Button>`, and type stories as `StoryObj<typeof meta>`.'
      : 'Export the meta as the default export and each story as a named export.';
  const network = inputs.msw
    ? `Every story of a component that fetches gets its requests mocked with MSW (the project has its addon): give the story \`beforeEach({ msw }) { msw.use(http.get('/api/users', () => HttpResponse.json([...]))) }\`. Never call a real service, and never fake one with a module mock or a replaced \`fetch\`.`
    : 'A story never calls a real service. This project has no MSW setup: do not add it or any other dependency, and do not replace `fetch`; give the component its data through props or args instead, or ask how the project wants network calls mocked.';
  return `# Write the component and its stories

Every component you create or change gets stories: one for each distinct state it can be in (variants, loading, empty, error, disabled), with realistic args. Never export a story under the name of a global such as \`Error\`: export \`ErrorState\` and set \`name: 'Error'\`. An interactive component also gets a \`play\` function that uses it and checks what the user sees; for a callback passed as \`fn()\`, check whether it was called, as that state expects. These rules are for the stories you write; do not rewrite existing stories only to follow them.

- ${imports} Import \`fn\`, \`expect\`, \`userEvent\` and \`mocked\` from \`@soroe/soroe/test\`.
- Leave \`title\` out of a new story file: soroe makes it from the file path.
- \`play: async ({ canvas, userEvent }) => { ... }\`: query \`canvas\` directly, by role or label, without wrapping it in \`within()\`. \`userEvent.click(element)\` takes no options; to check a disabled element, assert \`toBeDisabled()\` instead of clicking it.
- ${network}
- Mock a module only for a dependency that is not a network call: register it in \`${preview}\` with \`sb.mock(import('../src/lib/api'), { spy: true })\` (\`sb\` from \`@soroe/soroe\`, the path relative to that file, as a string literal), then set its result for each story in \`beforeEach\` with \`mocked(getUser).mockResolvedValue(...)\`.`;
}

function testStoriesMcp(): string {
  return `# Test the stories

The tools named here are tools of the soroe dev server's MCP endpoint (\`/mcp\`).

\`test-run\` renders stories in headless Chrome and runs their \`play\` functions and accessibility checks. While you work, test only what your change affects: \`changed: true\` picks the stories of the uncommitted changes (\`changed: "main"\` adds what the branch committed), and \`files\` (parts of story file paths) or \`stories\` (\`[{ "storyId": "…" }]\`) narrow it further. Without arguments it tests every story.

Its result lists the passing and failing stories, each failure with its error and the lines of your files it came from, the accessibility violations, what the stories wrote to the console and a result. Console output does not fail a story, but often shows a mistake (a missing \`key\`, a prop the element does not know): fix what your change caused. The tests do not check types: ${TYPE_CHECK} Fix only the accessibility violations your change caused and report the others. For visual ones, such as color contrast, ask before changing the design. Never change the accessibility test level (\`parameters.a11y.test\`) to make violations pass. In CI, \`bunx soroe test\` runs every story the same way.`;
}

function testStories(): string {
  return `# Test the stories

\`bunx soroe tools test run\` renders stories in headless Chrome and runs their \`play\` functions and accessibility checks. Run it from the folder of the soroe config. While you work, test only what your change affects: \`--changed\` picks the stories of the uncommitted changes (\`--changed main\` adds what the branch committed), and story files or ids narrow it further.

\`\`\`sh
bunx soroe tools test run --changed                # the stories the uncommitted changes affect
bunx soroe tools test run src/Button.stories.tsx   # the stories of these story files
bunx soroe tools test run --stories '[{"storyId":"components-button--primary"}]'
bunx soroe tools test run                          # every story
\`\`\`

It prints the passing and failing stories, each failure with its error and the lines of your files it came from, the accessibility violations, what the stories wrote to the console and a result, and exits with 1 when something fails. Console output does not fail a story, but often shows a mistake (a missing \`key\`, a prop the element does not know): fix what your change caused. The tests do not check types: ${TYPE_CHECK} Fix only the accessibility violations your change caused and report the others. For visual ones, such as color contrast, ask before changing the design. Never change the accessibility test level (\`parameters.a11y.test\`) to make violations pass. In CI, \`bunx soroe test\` runs every story the same way.`;
}

/** The text of one skill, for this project. */
export function skillText(id: SkillId, inputs: SkillInputs): string {
  if (id === 'component-docs') return inputs.mcp ? componentDocsMcp() : componentDocs();
  if (id === 'write-stories') return writeStories(inputs);
  if (id === 'test-stories') return inputs.mcp ? testStoriesMcp() : testStories();
  if (id === 'ui-review') return uiReview(inputs.mcp);
  return setupText(inputs);
}

const LOCKFILES: [string, SkillInputs['packageManager']][] = [
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
];

/** The package manager of the project, from the nearest lockfile up (bun when there is none). */
async function packageManager(root: string): Promise<SkillInputs['packageManager']> {
  const dirs = [root];
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder up to the root of the disk
  for (let dir = root; dirname(dir) !== dir; dir = dirname(dir)) dirs.push(dirname(dir));
  const candidates = dirs.flatMap((dir) =>
    LOCKFILES.map(([file, pm]) => ({ path: join(dir, file), pm })),
  );
  const found = await Promise.all(candidates.map((c) => Bun.file(c.path).exists()));
  return candidates[found.indexOf(true)]?.pm ?? 'bun';
}

/** What `skillInputs` reads from the loaded config, and `--mcp`. */
export type ProjectFacts = {
  renderer: string;
  version: string;
  addons: string[];
  mcp: boolean;
};

const MSW_ADDON = '@soroe/soroe/addons/msw';

/** What the skills need to know, read from the project. */
export async function skillInputs(
  root: string,
  preview: string | undefined,
  facts: ProjectFacts,
): Promise<SkillInputs> {
  const source =
    preview === undefined
      ? ''
      : await Bun.file(preview)
          .text()
          .catch(() => '');
  const pkg = await Bun.file(`${root}/package.json`)
    .text()
    .catch(() => '');
  return {
    previewFile: preview === undefined ? undefined : relative(root, preview),
    csfFactories: /\bdefinePreview\s*\(/u.test(source),
    typescript: preview === undefined ? true : /\.[cm]?tsx?$/u.test(preview),
    msw:
      facts.addons.includes(MSW_ADDON) ||
      source.includes(MSW_ADDON) ||
      pkg.includes('"msw-storybook-addon"'),
    packageManager: await packageManager(root),
    ...facts,
  };
}
