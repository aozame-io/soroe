/**
 * Toolsets for AI agents: named tools with typed arguments that print Markdown (or JSON data).
 * The `soroe tools` command runs them; their names follow Storybook 11's `storybook tools`.
 */
import type { Ref } from '../options/refs';
import type { StoryGraph } from '../project/graph';
import type { TestSummary } from '../runner/runner';
import type { StoryIndex } from '../types';
import type { Catalog, Want } from './load';

/** The project the tools look at: its story index, and the import graph of its stories. */
export type Project = {
  root: string;
  /** `--config-dir`, for the tools that build the catalog. */
  configDir?: string | undefined;
  index: StoryIndex;
  /** Why each story file that could not be read is missing from the index. */
  unreadable: string[];
  graph: () => Promise<StoryGraph>;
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
  run: (input: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>;
};

export type Toolset = { id: string; description: string; tools: Tool[] };

/** The tool with the arguments it takes in a catalog that composes others. */
export const withComposedArgs = (tool: Tool): Tool => ({
  ...tool,
  args: { ...tool.args, ...tool.composedArgs },
});

/** Problems with the arguments of a call, one line each; empty when they are fine. */
export function argProblems(tool: Tool, input: Record<string, unknown>): string[] {
  const problems: string[] = [];
  Object.entries(input).forEach(([key, value]) => {
    const spec = tool.args[key];
    if (spec === undefined) problems.push(`- Unknown flag \`--${key}\`.`);
    else if (!fits(spec, value))
      problems.push(`- \`${key}\`: expected ${spec.type}, got ${JSON.stringify(value)}`);
  });
  Object.entries(tool.args).forEach(([key, spec]) => {
    if (spec.required === true && input[key] === undefined) problems.push(`- \`${key}\`: required`);
  });
  return problems;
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
