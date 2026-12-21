/**
 * The `ui-review` skill: find the stories a change reaches and show them to the person on the dev
 * server's review page. Same purpose and steps as Storybook 11's, in soroe's words; with `--mcp` it
 * names the tools of the dev server's `/mcp` endpoint instead of commands.
 */
const T = 'bunx soroe tools';

const EXAMPLE = `{
    "title": "Rounder buttons",
    "description": "The **Button** corner radius goes from 4px to 8px.",
    "collections": [
      { "title": "Button variants", "rationale": "The component that changed.", "storyIds": ["button--primary", "button--disabled"] },
      { "title": "Forms that use it", "rationale": "Where the change shows up in context.", "storyIds": ["login-form--default"] }
    ],
    "changedFiles": ["src/Button.tsx"]
  }`;

/** The words that differ between commands and MCP tools. */
type Names = {
  changed: string;
  find: string;
  create: string;
  /** How a result is called: what a command "prints", what a tool "returns". */
  output: string;
};

const CLI: Names = {
  changed: 'stories changed',
  find: 'find-by-component',
  create: 'review create',
  output: 'output',
};

const MCP: Names = {
  changed: 'stories-changed',
  find: 'stories-find-by-component',
  create: 'review-create',
  output: 'result',
};

function findText(n: Names, mcp: boolean): string {
  const run = mcp ? 'Call' : 'Run';
  const own = mcp
    ? ''
    : ' Run it in a command of its own and read all of its output, without `head` or `tail`.';
  return `${run} \`${n.changed}\` after your last edit and before every review, also when you already know the ids of the stories you wrote: it adds the stories of other components your change reaches.${own} It covers all your edits so far, so checks in between (a type check, a test run) need no new call. Take story ids only from the ${n.output} of these ${mcp ? 'tools' : 'commands'}, and wait for it before you use an id: never build one from a file name, an export name, a title or memory. When \`${n.changed}\` leaves out a file you touched, pass that file to \`${n.find}\`; for a shared file without stories of its own (a design token, a theme, a helper, a hook), pass the components that use it. When \`${n.find}\` says stories are hidden by \`maxDistance\`, ${mcp ? 'call it again' : 'run it again'} with a higher \`maxDistance\`. When none of them finds a story for a component, it has no stories yet: say so, or write them.`;
}

function createText(n: Names, mcp: boolean): string {
  return `Create a review when the person (or the agent instructions of the project) asks for one, or asks to see components, stories or their states. When you changed files, take the story ids from \`${n.changed}\` ${mcp ? 'called' : 'run'} after your last edit (and from \`${n.find}\` only for a file it leaves out), also when you only wrote stories; never from the test ${n.output}. Group the stories into two to five collections, from the changed component up to the pages that show it (one is enough when only one component is affected), and include every story you wrote. List every file you created or changed in \`changedFiles\`, story files too. When the person only wants to see or browse components or stories and you changed nothing, create the same kind of review with \`"changedFiles": []\`. When nothing visible changed (a callback, tests, types), say so instead of creating a review.

A review shows the stories as they are when you create it: after another edit, create a new one. End your answer with the three lines ${mcp ? 'its result gives you' : 'the command prints'}, unchanged (the heading, the line of text and the 👉 link), with nothing after them. Do not add links to single stories next to them, or the review link anywhere else in your answer.`;
}

function previewText(n: Names): string {
  return `Only to look at one story while you work on it, or when the person asks for a direct link. It does not replace the review, unless \`${n.create}\` keeps failing after you fixed what it reported: then share these links and say why.`;
}

function cliText(): string {
  return `# Review UI changes in the catalog

Some commands print what to do next; follow that too. Add \`--help\` to a command only when a call fails.

## The dev server

Only \`review create\` and \`stories preview\` need the running dev server (\`bunx soroe dev\`); they find the one of this project themselves. Every other command works without it. In a sandbox, only these two commands and starting the dev server need extra permissions, because they use a local port.

1. Do not check a URL first: run the command. Only when it says no dev server was found, start one in the background with the project's own script for it (or \`bunx soroe dev\`), without extra flags, wait until it prints its URL, and run the command again. Never start a second one next to one that runs.
2. Leave the dev server running when you are done: the person keeps browsing the stories in it. Never stop it after checking your work.

## Find the stories

\`\`\`sh
${T} stories changed   # the stories your uncommitted changes reach
${T} stories find-by-component --componentPaths '["/abs/path/Button.tsx"]'   # only for files stories changed leaves out
${T} docs list --withStoryIds true   # every story id
\`\`\`

${findText(CLI, false)}

## Create the review

\`\`\`sh
${T} review create --input '${EXAMPLE.replaceAll('\n  ', '\n')}'
\`\`\`

${createText(CLI, false)}

## Link to one story

\`\`\`sh
${T} stories preview --stories '[{"storyId":"<id>"}]'   # direct links to stories
\`\`\`

${previewText(CLI)}`;
}

function mcpText(): string {
  return `# Review UI changes in the catalog

The tools named here are tools of the soroe dev server's MCP endpoint (\`/mcp\`). Some tools return what to do next; follow that too.

## Find the stories

- \`stories-changed\`: the stories your uncommitted changes reach
- \`stories-find-by-component\` with \`componentPaths: ["/abs/path/Button.tsx"]\`: only for files \`stories-changed\` leaves out
- \`docs-list\` with \`withStoryIds: true\`: every story id

${findText(MCP, true)}

## Create the review

Call \`review-create\` with:

\`\`\`json
${EXAMPLE.replaceAll('\n  ', '\n')}
\`\`\`

${createText(MCP, true)}

## Link to one story

- \`stories-preview\` with \`stories: [{ "storyId": "<id>" }]\`: direct links to stories

${previewText(MCP)}`;
}

export function uiReview(mcp: boolean): string {
  return mcp ? mcpText() : cliText();
}
