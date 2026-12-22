/**
 * The dev server's MCP endpoint (`/mcp`), like Storybook 11's `@storybook/addon-mcp`: the same
 * tools as `soroe tools`, named as MCP tools (`docs-list`, `docs-show`, `docs-show-story`), over
 * MCP's Streamable HTTP transport. Answers each request with one JSON response and keeps no
 * session: every tool call reads the catalog as it is now.
 */
import { VERSION } from '../builder';
import { isRecord } from '../guards';
import { docsToolset } from './docs';
import { inspectToolset } from './inspect';
import { landingPage, wantsPage } from './mcpHttp';
import { reviewToolset } from './review';
import { storiesToolset } from './stories';
import { testToolset } from './testRun';
import {
  argProblems,
  withComposedArgs,
  type Tool,
  type ToolContext,
  type Toolset,
} from './toolset';

/** What the tools read (see ./sources.ts). */
type Sources = Pick<ToolContext, 'catalog' | 'project' | 'refs'>;
/** The sources, and where the client reached the dev server (for links). */
type Served = Sources & { origin: string };

const TOOLSETS: Toolset[] = [
  storiesToolset,
  reviewToolset,
  testToolset,
  docsToolset,
  inspectToolset,
];
/** Protocol versions this endpoint speaks; the newest is offered when the client's is unknown. */
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const name = (set: string, tool: string): string => `${set}-${tool}`;
const ref: ToolContext['ref'] = name;

/** Sent with `initialize`: how an agent should use the tools. */
const INSTRUCTIONS = `## Component documentation

Never make up a component prop: use only props that these tools document or that the example stories show. A prop that is not documented does not exist; tell the user instead of guessing it from a name or another library.

1. Call **${ref('docs', 'list')}** once at the start of a task to find the ids of the components and docs pages.
2. Call **${ref('docs', 'show')}** with an \`id\` from that list for a component's props, examples and stories.
3. Call **${ref('docs', 'show-story')}** for the code of a story that ${ref('docs', 'show')} only lists.

Use only ids these tools return; never guess one.`;

function schema(tool: Tool): Record<string, unknown> {
  const entries = Object.entries(tool.args);
  return {
    type: 'object',
    properties: Object.fromEntries(
      entries.map(([key, spec]) => [
        key,
        {
          type: spec.type.includes('|') ? spec.type.split('|') : spec.type,
          description: spec.description,
        },
      ]),
    ),
    required: entries.filter(([, spec]) => spec.required === true).map(([key]) => key),
    additionalProperties: false,
  };
}

const tools = TOOLSETS.flatMap((set) =>
  set.tools.map((tool) => ({ set, tool, mcpName: name(set.id, tool.name) })),
);

/** The tools as this catalog has them: with `storybookId` when it composes others. */
async function toolsFor(sources: Sources): Promise<typeof tools> {
  const refs = (await sources.refs?.()) ?? [];
  if (refs.length === 0) return tools;
  return tools.map(({ set, tool, mcpName }) => ({ set, mcpName, tool: withComposedArgs(tool) }));
}

type Rpc = { id?: unknown; method?: unknown; params?: unknown };
type Reply = { result: unknown } | { error: { code: number; message: string } };

/** A tool's result: its Markdown, flagged when the tool failed. */
const text = (t: string, isError: boolean, image?: { data: string; mimeType: string }): Reply => ({
  result: {
    content: [
      { type: 'text', text: t },
      ...(image === undefined ? [] : [{ type: 'image', ...image }]),
    ],
    ...(isError ? { isError } : {}),
  },
});

async function call(
  method: string,
  params: Record<string, unknown>,
  sources: Served,
): Promise<Reply> {
  if (method === 'initialize') {
    const asked = typeof params['protocolVersion'] === 'string' ? params['protocolVersion'] : '';
    return {
      result: {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'soroe', version: VERSION },
        instructions: INSTRUCTIONS,
      },
    };
  }
  if (method === 'ping') return { result: {} };
  if (method === 'tools/list') {
    const own = await toolsFor(sources);
    return {
      result: {
        tools: own.map(({ tool, mcpName }) => ({
          name: mcpName,
          title: tool.title,
          description: tool.description(ref),
          inputSchema: schema(tool),
        })),
      },
    };
  }
  if (method !== 'tools/call')
    return { error: { code: -32_601, message: `Method not found: ${method}` } };
  const own = await toolsFor(sources);
  const found = own.find((t) => t.mcpName === params['name']);
  if (found === undefined)
    return { error: { code: -32_602, message: `Unknown tool: ${String(params['name'])}` } };
  const input = isRecord(params['arguments']) ? params['arguments'] : {};
  const problems = argProblems(found.tool, input);
  if (problems.length > 0)
    return text(`Invalid arguments for ${found.mcpName}:\n\n${problems.join('\n')}`, true);
  try {
    const out = await found.tool.run(input, {
      ...sources,
      ref,
      call: (set, tool, args) => `${name(set, tool)} ${JSON.stringify(args)}`,
      transport: 'mcp',
    });
    return text(out.markdown, !out.ok, out.image);
  } catch (error) {
    return text(
      `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
      true,
    );
  }
}

async function answer(message: unknown, sources: Served): Promise<unknown> {
  const msg: Rpc = isRecord(message) ? message : {};
  // a notification (no id), such as notifications/initialized, gets no answer
  if (msg.id === undefined) return undefined;
  if (typeof msg.method !== 'string')
    return { jsonrpc: '2.0', id: msg.id, error: { code: -32_600, message: 'Invalid request' } };
  const reply = await call(msg.method, isRecord(msg.params) ? msg.params : {}, sources);
  return { jsonrpc: '2.0', id: msg.id, ...reply };
}

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** The response of `/mcp` to one HTTP request (see ./mcpHttp.ts for the ones it refuses). */
export async function mcpResponse(req: Request, given: Sources): Promise<Response> {
  const sources: Served = { ...given, origin: new URL(req.url).origin };
  if (req.method === 'DELETE') return new Response(null, { status: 204 });
  if (wantsPage(req)) {
    const { origin, pathname } = new URL(req.url);
    const own = await toolsFor(given);
    return landingPage(
      `${origin}${pathname}`,
      own.map(({ mcpName, tool }) => ({ name: mcpName, tool })),
    );
  }
  // no server-sent events: the client then sends everything as POST
  if (req.method !== 'POST')
    return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(
      { jsonrpc: '2.0', id: null, error: { code: -32_700, message: 'Parse error' } },
      400,
    );
  }
  if (Array.isArray(body)) {
    const all = await Promise.all(body.map((m) => answer(m, sources)));
    const replies = all.filter((r) => r !== undefined);
    return replies.length === 0 ? new Response(null, { status: 202 }) : json(replies);
  }
  const reply = await answer(body, sources);
  return reply === undefined ? new Response(null, { status: 202 }) : json(reply);
}
