/**
 * The `setup` skill: make the catalog work for the project's real components (the shared preview,
 * mocks, themes) and write the first stories. Same goal and steps as Storybook 11's, in soroe's
 * words, filled in for this project.
 */
import type { SkillInputs } from './content';

const JSX_RENDERERS = new Set(['react', 'preact', 'hono']);

const ADD_DEV: Record<SkillInputs['packageManager'], string> = {
  bun: 'bun add -d',
  npm: 'npm install -D',
  pnpm: 'pnpm add -D',
  yarn: 'yarn add -D',
};

function storyExtension(i: SkillInputs): string {
  const jsx = JSX_RENDERERS.has(i.renderer);
  if (i.typescript) return jsx ? '.stories.tsx' : '.stories.ts';
  return jsx ? '.stories.jsx' : '.stories.js';
}

function info(i: SkillInputs): string {
  const rows: [string, string][] = [
    ['soroe', i.version],
    ['Renderer', i.renderer],
    ['Preview file', i.previewFile === undefined ? 'none yet' : `\`${i.previewFile}\``],
    ['Language', i.typescript ? 'TypeScript' : 'JavaScript'],
    ['Package manager', i.packageManager],
    ['Addons', i.addons.length === 0 ? 'none' : i.addons.map((a) => `\`${a}\``).join(', ')],
  ];
  return ['| Property | Value |', '| --- | --- |', ...rows.map(([k, v]) => `| ${k} | ${v} |`)].join(
    '\n',
  );
}

function verify(i: SkillInputs): string {
  const run = i.mcp
    ? 'Call `test-run` once with every new story file in `files`'
    : `Run \`bunx soroe tools test run <every new story file>\` once`;
  const again = i.mcp
    ? 'call `test-run` again with only the files that failed'
    : 'run it again with only the files that failed';
  return `${run}: the first run covers all the new stories together, never one file before that. Then run the project's type check (its script in \`package.json\`, usually \`tsc --noEmit\`) once and read all of its output.

For each failure: read the error; when several stories fail the same way, fix the shared preview, not the stories; then ${again}. Give up on a file after about five tries and leave its \`'needs-work'\` tag for the person. Do not swap a story that keeps failing for an easier one that shows less of the component.

When a file passes, remove \`'needs-work'\` from its meta, so its tags are \`['ai-generated']\`.`;
}

export function setupText(i: SkillInputs): string {
  const preview = i.previewFile ?? `.soroe/preview.${i.typescript ? 'ts' : 'js'}`;
  const ext = storyExtension(i);
  const msw = i.msw
    ? '`msw-storybook-addon` is installed already: use it.'
    : `Add MSW only when a story you picked fetches data: \`${ADD_DEV[i.packageManager]} msw msw-storybook-addon\`, \`bunx msw init public\`, \`staticDirs: ['public']\` and \`addons: ['msw-storybook-addon']\` in the soroe config, and \`loaders: [mswLoader()]\` (from \`msw-storybook-addon/csf3\`) in \`${preview}\`.`;
  return `# Set up the catalog for this project

## Project

${info(i)}

The goal: the catalog renders this project's real components the way the app does. Set up \`${preview}\` with what the app wraps its pages in, mock what the stories need (network, dates, browser storage), wire the app's themes, and write up to 10 story files (\`*${ext}\`) next to their components. Add \`play\` functions only where they prove something.

## Rules (they are time limits, not suggestions)

1. **Never read or search \`node_modules\`.** The imports in this skill are right; when something seems off, read this skill again.
2. **Read at most about 12 files before you write code**: \`index.html\`, the entry file, the app root, providers, routing, the global CSS, two or three real pages or components, a hook or two, one test. Then summarize and move on.
3. **Edit what exists.** ${i.previewFile === undefined ? `There is no preview file yet: create \`${preview}\`.` : `Edit \`${preview}\`: add to its config, never overwrite it.`}
4. **Keep the person's work.** Never delete, move or rewrite stories, components or config that were there before you started.
5. **Test in one batch.** Write all the stories first, then run the tests once over all of them.
6. **Install with ${i.packageManager}** (\`${ADD_DEV[i.packageManager]} <package>\`), and run soroe with \`bunx soroe\`.
7. **Fix the shared preview** rather than working around the same failure in each story.
8. **Stop when "Done when" holds.** No polishing after that.

## Steps

### 1. Find out what a page needs to render (12 reads at most)

Look for: stylesheets, fonts and mount or portal elements in \`index.html\`; the providers around the app in the entry file and the app root; global CSS, CSS variables and how the theme is switched (a class or \`data-*\` attribute on \`<html>\`, or a provider); the requests made while rendering (\`fetch\`, query hooks, their base URL); \`localStorage\`, \`sessionStorage\` and cookie keys read while rendering; \`createPortal\` targets; and one or two real pages to copy patterns from. Stop when you can say which providers, CSS, browser state and requests a typical page needs.

### 2. The shared preview

In \`${preview}\`: import the global CSS, wrap stories in the app's providers with a decorator (a router too when components use links), and set the \`parameters\` most stories need. Give every story the same start: reset browser storage and the like in a \`beforeEach\` of the preview.

### 3. Portals

When components render into a portal root that the app's HTML provides, create it in a decorator (and remove it after), not in \`previewBody\`, so each story starts clean.

### 4. Mocks, only what the picked stories need

- Network: ${msw} Never call a real service from a story.
- Dates: when what a story shows depends on today's date, fix the date in its \`beforeEach\` (with \`mockdate\`, installed only then).
- Other modules (analytics, storage wrappers): register them with \`sb.mock(import('../src/lib/x'), { spy: true })\` in \`${preview}\` and set results per story with \`mocked(...)\` from \`@soroe/soroe/test\`.

### 5. Themes and backgrounds

When the app has light and dark (or more) themes, add \`withThemeByClassName\` or \`withThemeByDataAttribute\` from \`@soroe/soroe/addons/themes\` to the preview's decorators, matching how the app switches them. Add one story named \`CssCheck\` to the whole catalog whose \`play\` reads a computed style of a component (\`getComputedStyle\`) and checks it against a value from the component's own CSS: it proves the styles load.

### 6. Write up to 10 story files, all at once

Pick components that show the app: a few shared ones (button, input, card), a few that use the providers or fetch data, and one or two whole pages. Put each file next to its component, leave \`title\` out (soroe makes it from the path), and give the meta \`tags: ['ai-generated', 'needs-work']\`. Write one story per state that matters, with realistic args. Look up the components first with ${i.mcp ? '`docs-list` and `docs-show`' : '`bunx soroe tools docs list` and `docs show`'} when the catalog already lists them.

### 7. \`play\` functions only where they prove something

A story that only changes args needs no \`play\`: rendering it already fails when the component throws. A \`play\` checks something the render alone does not: an ARIA state (\`aria-expanded\`, \`aria-checked\`), an arg shown as text or an attribute, data that arrives later (\`findBy…\`), or a portal in the right place (query \`canvasElement.ownerDocument.body\`). Take \`canvas\` and \`userEvent\` from the \`play\` arguments, and \`expect\` and \`waitFor\` from \`@soroe/soroe/test\`; use \`within\` only for a portal.

### 8. Test in one batch, then only what fails

${verify(i)}

### 9. Clean up

Remove debugging code, wide mocks you added while searching, dependencies you no longer use, and files you only wrote to try something. Delete no stories that were there before.

## Done when

- One \`CssCheck\` story checks a real computed style.
- Every new story file that passes has \`tags: ['ai-generated']\`; the ones that still fail keep \`'needs-work'\`.
- The tests of the new files pass, and so does the type check for the files you changed.
- The shared preview is enough: stories need no fetch or provider workarounds of their own.
- Each dependency you added is used by at least one passing story; MSW or date mocks that the project had before stay.`;
}
