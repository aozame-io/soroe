/**
 * `soroe skills [id] [--all]`: prints the agent skills for this project, like Storybook 11's
 * `storybook skills`. `soroe skills install` writes the SKILL.md files and the AGENTS.md section.
 */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { setLogLevel } from '../../shared/log';
import { VERSION } from '../build/version';
import { BUILTIN_ADDONS } from '../config/addonResolve';
import { loadConfig } from '../config/config';
import { isSkillId, SKILL_BLURBS, SKILL_IDS, skillInputs, skillText } from './content';
import { installSkills } from './install';

const COMMAND = 'bunx soroe skills';

function pad(list: [string, string][]): string[] {
  const width = Math.max(...list.map(([a]) => a.length)) + 2;
  return list.map(([a, b]) => `  ${a.padEnd(width)}${b}`);
}

function help(): string {
  const rows: [string, string][] = [
    ['--cwd <path>', 'Project directory of the catalog (default: current directory)'],
    ['-c, --config-dir <path>', 'Folder with the config, inside the project directory'],
    ['--all', 'Print every skill in full'],
    ['--mcp', "Name the tools of the dev server's MCP endpoint instead of commands"],
    ['-h, --help', 'Show this usage and every skill'],
  ];
  const skills: [string, string][] = SKILL_IDS.map((id) => [id, SKILL_BLURBS[id]]);
  return [
    `Usage: ${COMMAND} [options] [id]`,
    `       ${COMMAND} install`,
    '',
    'Agent skills for this catalog.',
    '',
    'Options:',
    ...pad(rows),
    '',
    'Skills:',
    ...pad(skills),
    '',
    `Print a skill with \`${COMMAND} <id>\`, or every skill with \`${COMMAND} --all\`.`,
    `\`${COMMAND} install\` puts them into .claude/skills/ and .agents/skills/ and adds a section to AGENTS.md.`,
  ].join('\n');
}

type Outcome = { code: number; out: string };

/** `soroe skills …`: the exit code and the text to print. */
export async function skillsCommand(tokens: string[]): Promise<Outcome> {
  const { values, positionals } = parseArgs({
    args: tokens,
    allowPositionals: true,
    options: {
      cwd: { type: 'string' },
      'config-dir': { type: 'string', short: 'c' },
      all: { type: 'boolean', default: false },
      mcp: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const cwd = resolve(values.cwd ?? process.cwd());
  const [id, ...rest] = positionals;
  if (values.help || (id === undefined && !values.all)) return { code: 0, out: help() };
  if (id === 'install') {
    const written = await installSkills(cwd);
    return {
      code: 0,
      out:
        written.length === 0
          ? 'The skills and the AGENTS.md section are up to date.'
          : `Wrote ${written.join(', ')}.\nThe section between the soroe-skills markers is updated by \`${COMMAND} install\`; remove the markers to keep your own edits.`,
    };
  }
  if (id !== undefined && !isSkillId(id))
    return { code: 1, out: `Unknown skill "${id}". Available skills: ${SKILL_IDS.join(', ')}.` };
  if (id !== undefined && values.all)
    return {
      code: 1,
      out: `\`--all\` prints every skill and takes no skill id; drop "${id}" or \`--all\`.`,
    };
  if (rest.length > 0)
    return {
      code: 1,
      out: `Unexpected arguments: ${rest.map((t) => `"${t}"`).join(' ')}. Run \`${COMMAND} --help\` for usage.`,
    };
  const config = await loadConfig(cwd, { configDir: values['config-dir'] });
  const builtin = new Set(BUILTIN_ADDONS.map((a) => a.id));
  const inputs = await skillInputs(config.root, config.preview, {
    renderer: config.renderer,
    version: VERSION,
    addons: config.addons.map((a) => a.id).filter((a) => !builtin.has(a)),
    mcp: values.mcp,
  });
  const ids = id === undefined ? SKILL_IDS : [id];
  return { code: 0, out: ids.map((s) => skillText(s, inputs)).join('\n\n---\n\n') };
}

/** Runs `soroe skills …` (the words after `skills`); returns the exit code. */
export async function runSkills(tokens: string[]): Promise<number> {
  setLogLevel('warn');
  const { code, out } = await skillsCommand(tokens);
  (code === 0 ? process.stdout : process.stderr).write(`${out}\n`);
  return code;
}
