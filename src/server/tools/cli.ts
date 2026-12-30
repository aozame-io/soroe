/**
 * `soroe tools [toolset] [tool] [--key value …]`: runs the tools for AI agents from the command
 * line, like Storybook 11's `storybook tools`. Prints Markdown, or the result's data with `--json`.
 * Reads the project's stories itself, so no dev server needs to run.
 */
import { resolve } from 'node:path';

import { unknown } from '#vendor/valibot.js';

import { buildIndex } from '../../compile/indexer/indexer';
import { setLogLevel } from '../../shared/log';
import { Table } from '../../shared/model/lists';
import { Port } from '../../shared/model/names';
import { read, readJson } from '../../shared/model/read';
import type { StoryIndex } from '../../shared/types';
import { loadConfig } from '../config/config';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { docsToolset } from './docs';
import { inspectToolset } from './inspect';
import { reviewToolset } from './review';
import { toolSources } from './sources';
import { storiesToolset } from './stories';
import { testToolset } from './testRun';
import {
  argProblems,
  withComposedArgs,
  type Tool,
  type ToolContext,
  type Toolset,
} from './toolset';

const TOOLSETS: Toolset[] = [
  storiesToolset,
  reviewToolset,
  testToolset,
  docsToolset,
  inspectToolset,
];

const COMMAND = 'bunx soroe tools';

const OPTIONS: [string, string][] = [
  ['--cwd <path>', 'Project directory of the catalog (default: current directory)'],
  ['-c, --config-dir <path>', 'Folder with the config, inside the project directory'],
  ['-p, --port <number>', "Port of the running dev server, for links (default: the config's port)"],
  ['--input <object>', "Raw JSON object with the tool's arguments (for complex values)"],
  ['--json', "Print the tool's result data as JSON instead of Markdown"],
  ['-o, --output <path>', 'Write the result to a file instead of stdout'],
  ['-h, --help', 'List the tools, or show one tool with its arguments'],
];

type Parsed = {
  positionals: string[];
  /** `--key value` flags: the text as typed, or true for a flag without a value. */
  args: Record<string, string | true>;
  cwd: string;
  configDir: string | undefined;
  port: string | undefined;
  json: boolean;
  output: string | undefined;
  help: boolean;
  input: string | undefined;
};

/** A flag's value: JSON when it parses (`true`, `3`, `["a"]`), else the text itself. */
const flagValue = (text: string): unknown => readJson(unknown(), text) ?? text;

function parse(tokens: string[]): Parsed {
  const out: Parsed = {
    positionals: [],
    args: {},
    cwd: process.cwd(),
    configDir: undefined,
    port: undefined,
    json: false,
    output: undefined,
    help: false,
    input: undefined,
  };
  // oxlint-disable-next-line no-restricted-syntax -- an option can take the token behind it with it
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] ?? '';
    if (token === '-h' || token === '--help') out.help = true;
    else if (token === '--json') out.json = true;
    else if (token.startsWith('-')) {
      const [flag = '', inline] = token.replace(/^-+/u, '').split(/[=](.*)/su);
      const next = tokens[i + 1];
      const hasValue = inline !== undefined || (next !== undefined && !next.startsWith('--'));
      if (inline === undefined && hasValue) i += 1;
      const raw = inline ?? (hasValue ? (tokens[i] ?? '') : undefined);
      if (flag === 'cwd' && raw !== undefined) out.cwd = resolve(raw);
      else if ((flag === 'c' || flag === 'config-dir') && raw !== undefined) out.configDir = raw;
      else if ((flag === 'p' || flag === 'port') && raw !== undefined) out.port = raw;
      else if ((flag === 'o' || flag === 'output') && raw !== undefined) out.output = raw;
      else if (flag === 'input' && raw !== undefined) out.input = raw;
      else out.args[flag] = raw ?? true;
    } else {
      out.positionals.push(token);
    }
  }
  return out;
}

const pad = (rows: [string, string][]): string[] => {
  const width = Math.max(...rows.map(([a]) => a.length)) + 2;
  return rows.map(([a, b]) => `  ${a.padEnd(width)}${b}`);
};

function argLines(tool: Tool): string[] {
  const entries = Object.entries(tool.args);
  if (entries.length === 0) return ['Arguments: none.'];
  return [
    'Arguments:',
    ...entries.map(
      ([key, spec]) =>
        `- \`--${key}\` (${spec.type}${spec.required === true ? ', required' : ''}): ${spec.description}`,
    ),
  ];
}

const ref: ToolContext['ref'] = (toolset, tool) => `${COMMAND} ${toolset} ${tool}`;

function overview(): string {
  const commands = pad(
    TOOLSETS.flatMap((set) =>
      set.tools.map((t): [string, string] => [`${set.id} ${t.name}`, t.title]),
    ),
  );
  return [
    `Usage: ${COMMAND} [options] [toolset] [tool] [args...]`,
    '',
    'Tools for AI agents: they read the components, stories and docs of the catalog.',
    '',
    'Options:',
    ...pad(OPTIONS),
    '',
    'Commands:',
    ...commands,
    '',
    'Individual `--key value` flags override entries of `--input`.',
    `Run \`${COMMAND} <toolset> <tool> --help\` for the description and arguments of one tool.`,
  ].join('\n');
}

function toolHelp(set: Toolset, tool: Tool): string {
  return [
    `Usage: ${ref(set.id, tool.name)}${tool.positional === undefined ? '' : ` [${tool.positional}...]`} [--key value ...]`,
    '',
    ...(tool.devServer === true
      ? ['Execution: requires a running soroe dev server; start it first.', '']
      : []),
    tool.description(ref),
    '',
    ...argLines(tool),
  ].join('\n');
}

function toolsetHelp(set: Toolset): string {
  return [
    `Usage: ${COMMAND} ${set.id} <tool> [--key value ...]`,
    '',
    `${set.id} — ${set.description}`,
    ...set.tools.flatMap((t) => [
      '',
      `  ${set.id} ${t.name}`,
      '',
      ...[t.description(ref), '', ...argLines(withComposedArgs(t))].map((l) =>
        l === '' ? l : `    ${l}`,
      ),
    ]),
  ].join('\n');
}

/** The project, read as a build would: its config and story index. */
async function loadProject({
  cwd,
  configDir,
}: Parsed): Promise<{ config: ResolvedConfig; index: StoryIndex; errors: string[] }> {
  const config = await loadConfig(cwd, { configDir });
  const { index, errors } = await buildIndex(config);
  return { config, index, errors };
}

type Outcome = { code: number; text: string };

async function dispatch(p: Parsed): Promise<Outcome> {
  const [setId, toolName, ...rest] = p.positionals;
  if (setId === undefined) return { code: 0, text: overview() };
  const set = TOOLSETS.find((s) => s.id === setId);
  if (set === undefined) {
    const known = TOOLSETS.map((s) => `- \`${s.id}\``).join('\n');
    return {
      code: 1,
      text: `Unknown toolset \`${setId}\`. soroe provides:\n\n${known}\n\nRun \`${COMMAND} --help\` for every tool.`,
    };
  }
  if (toolName === undefined) return { code: 0, text: toolsetHelp(set) };
  const named = set.tools.find((t) => t.name === toolName);
  if (named === undefined) {
    const known = set.tools.map((t) => `- \`${t.name}\``).join('\n');
    return {
      code: 1,
      text: `Unknown tool \`${toolName}\`. The \`${set.id}\` toolset provides:\n\n${known}\n\nRun \`${COMMAND} ${set.id}\` for their descriptions.`,
    };
  }
  const tool = withComposedArgs(named);
  if (p.help) return { code: 0, text: toolHelp(set, tool) };
  const path = ref(set.id, tool.name);
  if (rest.length > 0 && tool.positional === undefined)
    return {
      code: 1,
      text: `Unexpected argument \`${rest[0] ?? ''}\`. \`${path}\` takes no bare arguments: pass tool arguments as \`--key value\` flags (or via \`--input '<object>'\`).`,
    };
  const port = p.port === undefined ? undefined : read(Port, flagValue(p.port));
  if (p.port !== undefined && port === undefined)
    return { code: 1, text: `\`--port\` takes a whole number from 0 to 65535 (got "${p.port}").` };
  const base = p.input === undefined ? {} : readJson(Table, p.input);
  if (base === undefined) return { code: 1, text: '`--input` must be a JSON object.' };
  // A string argument keeps the text as typed (`--id 123` is the id "123"); others are JSON.
  const typed = Object.fromEntries(
    Object.entries(p.args).map(([k, v]) => {
      if (typeof v !== 'string' || tool.args[k]?.type === 'string') return [k, v];
      const value = flagValue(v);
      // `--files src/Button.stories.tsx`, as the bare argument
      return [k, k === tool.positional && !Array.isArray(value) ? [v] : value];
    }),
  );
  const bare =
    tool.positional === undefined || rest.length === 0 ? {} : { [tool.positional]: rest };
  const input: Record<string, unknown> = { ...base, ...bare, ...typed };
  const problems = argProblems(tool, input);
  if (problems.length > 0) {
    const valid = Object.keys(tool.args)
      .map((k) => `\`--${k}\``)
      .join(', ');
    return {
      code: 1,
      text: `Invalid arguments for \`${path}\`:\n\n${problems.join('\n')}\n\nValid flags: ${valid || 'none'}.`,
    };
  }
  const result = await tool.run(input, {
    ...toolSources(() => loadProject(p)),
    ref,
    call: (s, t, a) =>
      `${ref(s, t)}${Object.entries(a)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => ` --${k} ${typeof v === 'string' ? v : JSON.stringify(v)}`)
        .join('')}`,
    transport: 'cli',
    origin: port === undefined ? undefined : `http://localhost:${String(port)}`,
  });
  return {
    code: result.ok ? 0 : 1,
    text: p.json ? JSON.stringify(result.data, null, 2) : result.markdown,
  };
}

/** Runs `soroe tools …` (the words after `tools`); returns the exit code. */
export async function runTools(tokens: string[]): Promise<number> {
  const parsed = parse(tokens);
  // Info lines would mix with the output on stdout; warnings and errors go to stderr.
  setLogLevel('warn');
  const { code, text } = await dispatch(parsed);
  if (parsed.output === undefined) process.stdout.write(`${text}\n`);
  else await Bun.write(resolve(parsed.cwd, parsed.output), `${text}\n`);
  return code;
}
