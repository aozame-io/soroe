/**
 * `soroe skills install`: puts the skills where coding agents find them and tells agents when to
 * use them. Like Storybook 11's skill setup: a SKILL.md per skill in `.claude/skills/` (Claude
 * Code) and `.agents/skills/` (other agents), and a marked section in AGENTS.md. Each SKILL.md only
 * runs `soroe skills <id>`, so the instructions stay current when soroe is upgraded.
 */
import { join } from 'node:path';

import { SKILL_BLURBS, SKILL_IDS } from './content';

const BEGIN = '<!-- BEGIN:soroe-skills -->';
const END = '<!-- END:soroe-skills -->';
const SECTION = new RegExp(`^${BEGIN}[ \\t]*\\r?\\n[\\s\\S]*?^${END}[ \\t]*(?:\\r?\\n)?`, 'mu');
const SKILL_DIRS = ['.claude/skills', '.agents/skills'];
/** Claude Code reads CLAUDE.md, not AGENTS.md, unless CLAUDE.md imports it (`@AGENTS.md`). */
const CLAUDE_FILE = 'CLAUDE.md';
const IMPORTS_AGENTS = /(?:^|\s)@(?:\.\/)?AGENTS\.md\b/mu;

export const AGENTS_SECTION = `${BEGIN}
<!-- soroe updates this section. Remove both markers to keep your own edits. -->

## UI catalog (soroe)

For every change to how the UI looks (you create, change or delete a component, story, style, theme or design token), follow these steps in order. First invoke the skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. \`/component-docs\`: look up the components to reuse and their props.
2. \`/write-stories\`: write the stories of each component you create or change.
3. \`/test-stories\`: run the story tests of what you changed, and fix what fails.
4. \`/ui-review\`: when the person asks for a review or to see stories, create a review of what you changed.

To set up the catalog for this project's components for the first time, use \`/setup\`.

${END}
`;

function skillFile(id: (typeof SKILL_IDS)[number]): string {
  return `---
name: ${id}
description: ${SKILL_BLURBS[id]}
---

Run \`bunx soroe skills ${id}\` in a command of its own, from the folder of the soroe config, read all of its output without \`head\` or \`tail\`, and follow it.
`;
}

/** The file with the section added, or updated in place; undefined when nothing changes. */
export function withSection(content: string | undefined): string | undefined {
  const eol = content?.includes('\r\n') === true ? '\r\n' : '\n';
  const section = AGENTS_SECTION.replaceAll('\n', eol);
  if (content !== undefined && SECTION.test(content)) {
    const updated = content.replace(SECTION, () => section);
    return updated === content ? undefined : updated;
  }
  return content === undefined || content.trim() === ''
    ? section
    : `${content.trimEnd()}${eol}${eol}${section}`;
}

const read = async (path: string): Promise<string | undefined> => {
  const file = Bun.file(path);
  return (await file.exists()) ? file.text() : undefined;
};

/** Writes the skills and the AGENTS.md section; returns the files it wrote, from `root`. */
export async function installSkills(root: string): Promise<string[]> {
  const files = new Map<string, string>();
  SKILL_DIRS.forEach((dir) => {
    SKILL_IDS.forEach((id) => {
      files.set(`${dir}/${id}/SKILL.md`, skillFile(id));
    });
  });
  const [agents, claude] = await Promise.all([
    read(join(root, 'AGENTS.md')),
    read(join(root, CLAUDE_FILE)),
  ]);
  const agentsMd = withSection(agents);
  if (agentsMd !== undefined) files.set('AGENTS.md', agentsMd);
  // A CLAUDE.md that does not import AGENTS.md gets the section too, else Claude Code misses it
  if (claude !== undefined && !IMPORTS_AGENTS.test(claude)) {
    const claudeMd = withSection(claude);
    if (claudeMd !== undefined) files.set(CLAUDE_FILE, claudeMd);
  }
  const written: string[] = [];
  await Promise.all(
    [...files].map(async ([path, text]) => {
      if ((await read(join(root, path))) === text) return;
      await Bun.write(join(root, path), text);
      written.push(path);
    }),
  );
  return written.toSorted();
}
