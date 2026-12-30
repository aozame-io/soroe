/**
 * Toolsets for AI agents: named tools with typed arguments that print Markdown (or JSON data).
 * The `soroe tools` command runs them; their names follow Storybook 11's `storybook tools`.
 */
import { safeParse, type GenericSchema, type InferOutput } from '#vendor/valibot.js';

import { reasonOf } from '../../shared/model/notes';
import type { Ref } from '../../shared/options/refs';
import type { Catalog, Want } from '../../shared/published/load';
import type { StoryIndex } from '../../shared/types';
import type { StoryGraph } from '../project/graph';
import type { UsageGraph } from '../project/usage';
import type { TestSummary } from '../runner/runner';

/** The project the tools look at: its story index, and the import graph of its stories. */
export type Project = {
  root: string;
  /** `--config-dir`, for the tools that build the catalog. */
  configDir?: string | undefined;
  index: StoryIndex;
  /** Why each story file that could not be read is missing from the index. */
  unreadable: string[];
  graph: () => Promise<StoryGraph>;
  /** Which part of each file the stories use, for the list of changed stories. */
  usage: () => Promise<UsageGraph>;
  /** The config and preview files (absolute): a change to them can affect every story. */
  configFiles: string[];
  /** Whether @soroe/addon-a11y is in the project's addons (accessibility checks). */
  a11y: boolean;
  /** The dev server's port in the config. */
  port: number;
  /** In the dev server: runs tests (all without `only`) so that the catalog's test widget shows them. */
  runTests?:
    | ((only: ReadonlySet<string> | undefined, a11y: boolean) => Promise<TestSummary>)
    | undefined;
};

type ArgSpec = {
  type: 'string' | 'boolean' | 'integer' | 'array' | 'object' | 'boolean|string';
  description: string;
  required?: boolean;
  /** What it has to be, with its limits. `type` is what an agent is told of it. */
  model: GenericSchema;
};
type ArgSpecs = Record<string, ArgSpec>;

/** The checked arguments, as `run` gets them. */
type Values<Args extends ArgSpecs> = {
  [Key in keyof Args]:
    | InferOutput<Args[Key]['model']>
    | (Args[Key] extends { required: true } ? never : undefined);
};

type ToolResult = {
  ok: boolean;
  markdown: string;
  data: unknown;
  /** An image to send with the text over MCP (base64), such as a screenshot. */
  image?: { data: string; mimeType: string } | undefined;
};

export type ToolContext = {
  /**
   * The catalog's components and docs pages, read from its manifests. `want` says what the caller
   * needs: a source that fetches the files one by one reads only those.
   */
  catalog: (want?: Want) => Promise<Catalog>;
  /** The project's stories and their imports. */
  project: () => Promise<Project>;
  /** The catalogs this one composes (none when left out). */
  refs?: (() => Promise<Ref[]>) | undefined;
  /** How the output names a tool: `bunx soroe tools docs show` on the command line. */
  ref: (toolset: string, tool: string) => string;
  /** How the output shows a call of a tool with arguments. */
  call: (toolset: string, tool: string, args: Record<string, unknown>) => string;
  /** Where the call comes from: the `soroe tools` command or the dev server's MCP endpoint. */
  transport: 'cli' | 'mcp';
  /** Where the catalog is open (`http://localhost:6006`, where `soroe dev` listens); by default, the config's port. */
  origin?: string | undefined;
};

export type Tool = {
  /** The name on the command line, kebab-case (`show-story`). */
  name: string;
  title: string;
  description: (ref: ToolContext['ref']) => string;
  args: Record<string, ArgSpec>;
  /** More arguments, only for a catalog that composes others (`refs`). */
  composedArgs?: Record<string, ArgSpec>;
  /** The array argument that bare words on the command line go to (`test run Button.stories`). */
  positional?: string | undefined;
  /** It talks to the running dev server (the CLI help says so). */
  devServer?: true | undefined;
  /** Checks the arguments first; wrong ones are its answer. */
  run: (input: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>;
};

export type Toolset = { id: string; description: string; tools: Tool[] };

/** The tool with the arguments it takes in a catalog that composes others. */
export const withComposedArgs = (tool: Tool): Tool => ({
  ...tool,
  args: { ...tool.args, ...tool.composedArgs },
});

/** Where in an argument the problem is: `stories[1].storyId`. */
const placeOf = (key: string, path: readonly { key: unknown }[] = []): string =>
  path.reduce(
    (before, { key: part }) =>
      typeof part === 'number' ? `${before}[${String(part)}]` : `${before}.${String(part)}`,
    key,
  );

function readArgs(
  args: ArgSpecs,
  input: Record<string, unknown>,
): { values: Record<string, unknown>; problems: string[] } {
  const values: Record<string, unknown> = {};
  const problems: string[] = [];
  Object.entries(input).forEach(([key, value]) => {
    const spec = args[key];
    if (spec === undefined) {
      problems.push(`- Unknown flag \`--${key}\`.`);
      return;
    }
    if (value === undefined) return;
    if (!fits(spec, value)) {
      problems.push(`- \`${key}\`: expected ${spec.type}, got ${JSON.stringify(value)}`);
      return;
    }
    const result = safeParse(spec.model, value);
    if (result.success) values[key] = result.output;
    else {
      const [issue] = result.issues;
      problems.push(`- \`${placeOf(key, issue.path)}\`: ${reasonOf(issue)}`);
    }
  });
  Object.entries(args).forEach(([key, spec]) => {
    if (spec.required === true && input[key] === undefined) problems.push(`- \`${key}\`: required`);
  });
  return { values, problems };
}

/** Problems with the arguments of a call, one line each; empty when they are fine. */
export const argProblems = (tool: Tool, input: Record<string, unknown>): string[] =>
  readArgs(tool.args, input).problems;

/** A tool whose `run` gets the arguments as their models give them. */
export function defineTool<
  const Args extends ArgSpecs,
  // oxlint-disable-next-line typescript/no-generated-empty-object-type -- ほとんどの道具には、足す引数が無い
  const Composed extends ArgSpecs = Record<never, never>,
>({
  run,
  ...tool
}: Omit<Tool, 'args' | 'composedArgs' | 'run'> & {
  args: Args;
  composedArgs?: Composed;
  run: (input: Values<Args> & Partial<Values<Composed>>, ctx: ToolContext) => Promise<ToolResult>;
}): Tool {
  const all = { ...tool.args, ...tool.composedArgs };
  return {
    ...tool,
    run: (input, ctx) => {
      const { values, problems } = readArgs(all, input);
      if (problems.length > 0) {
        const markdown = `Invalid arguments:\n\n${problems.join('\n')}`;
        return Promise.resolve({ ok: false, markdown, data: { error: markdown } });
      }
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上で、引数ごとにその引数のモデルの出力を入れている。名前ごとの型は持てない
      return run(values as Values<Args> & Partial<Values<Composed>>, ctx);
    },
  };
}

const FITS: Record<ArgSpec['type'], (value: unknown) => boolean> = {
  string: (v) => typeof v === 'string',
  boolean: (v) => typeof v === 'boolean',
  integer: (v) => Number.isInteger(v),
  array: (v) => Array.isArray(v),
  object: (v) => typeof v === 'object' && v !== null && !Array.isArray(v),
  'boolean|string': (v) => typeof v === 'boolean' || typeof v === 'string',
};

const fits = (spec: ArgSpec, value: unknown): boolean => FITS[spec.type](value);
