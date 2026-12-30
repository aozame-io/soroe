/**
 * MCP's Streamable HTTP transport for a set of tools: answers each request with one JSON response
 * and keeps no session. Used by the dev server's `/mcp` (./mcp.ts) and by the server of a published
 * catalog (./published.ts), so it must run without Bun (in a Worker) and import nothing of the build.
 */
import {
  array,
  fallback,
  nullable,
  object,
  optional,
  pipe,
  union,
  type InferOutput,
} from '#vendor/valibot.js';

import { Table } from '../../shared/model/lists';
import { read, readBody, readJson } from '../../shared/model/read';
import { amount, cutText, shownText } from '../../shared/model/text';
import { landingPage, wantsPage } from '../request/mcpHttp';
import {
  argProblems,
  withComposedArgs,
  type Tool,
  type ToolContext,
  type Toolset,
} from './toolset';

/** What the tools read (see ./sources.ts). */
export type McpSources = Pick<ToolContext, 'catalog' | 'project' | 'refs'> & {
  /** Where links point; by default, where the client reached the server. */
  origin?: string | undefined;
};
type Served = McpSources & { origin: string };

export type McpOptions = {
  toolsets: Toolset[];
  /** Sent with `initialize`: how an agent should use the tools. */
  instructions: string;
  /** soroe's version, for `serverInfo`. */
  version: string;
};
/** Protocol versions this endpoint speaks; the newest is offered when the client's is unknown. */
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const name = (set: string, tool: string): string => `${set}-${tool}`;
const ref: ToolContext['ref'] = name;

/** How an agent should use the docs tools. */
export const DOCS_INSTRUCTIONS = `## Component documentation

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

type Named = { set: Toolset; tool: Tool; mcpName: string };

/** The tools as this catalog has them: with `storybookId` when it composes others. */
async function toolsFor(o: McpOptions, sources: McpSources): Promise<Named[]> {
  const tools = o.toolsets.flatMap((set) =>
    set.tools.map((tool) => ({ set, tool, mcpName: name(set.id, tool.name) })),
  );
  const refs = (await sources.refs?.()) ?? [];
  if (refs.length === 0) return tools;
  return tools.map(({ set, tool, mcpName }) => ({ set, mcpName, tool: withComposedArgs(tool) }));
}

/** The id goes back as it came. One that is no text or number cannot: the answer has `null` then. */
const RpcId = fallback(
  nullable(
    union([
      cutText('RpcId', { max: 1000 }),
      amount('RpcNumber', {
        min: Number.MIN_SAFE_INTEGER,
        max: Number.MAX_SAFE_INTEGER,
        whole: false,
      }),
    ]),
  ),
  null,
);
const Rpc = pipe(
  fallback(Table, {}),
  object({
    id: optional(RpcId),
    /** Empty: there is none. */
    method: shownText('RpcMethod', { max: 200 }),
    params: fallback(Table, {}),
  }),
);
type Rpc = InferOutput<typeof Rpc>;
/** Several messages may come at once. What is no message counts as one without an id. */
const Body = union([array(Rpc), Rpc]);
type Body = InferOutput<typeof Body>;

const Initialize = object({ protocolVersion: shownText('ProtocolVersion', { max: 100 }) });
const ToolCall = object({
  name: shownText('ToolName', { max: 200 }),
  arguments: fallback(Table, {}),
});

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

async function call(o: McpOptions, { method, params }: Rpc, sources: Served): Promise<Reply> {
  if (method === 'initialize') {
    const asked: string = read(Initialize, params)?.protocolVersion ?? '';
    return {
      result: {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'soroe', version: o.version },
        instructions: o.instructions,
      },
    };
  }
  if (method === 'ping') return { result: {} };
  if (method === 'tools/list') {
    const own = await toolsFor(o, sources);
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
  const asked = read(ToolCall, params);
  const own = await toolsFor(o, sources);
  const found = own.find((t) => t.mcpName === asked?.name);
  if (asked === undefined || found === undefined)
    return { error: { code: -32_602, message: `Unknown tool: ${asked?.name ?? ''}` } };
  const input = asked.arguments;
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

async function answer(o: McpOptions, msg: Rpc, sources: Served): Promise<unknown> {
  // a notification (no id), such as notifications/initialized, gets no answer
  if (msg.id === undefined) return undefined;
  if (msg.method === '')
    return { jsonrpc: '2.0', id: msg.id, error: { code: -32_600, message: 'Invalid request' } };
  const reply = await call(o, msg, sources);
  return { jsonrpc: '2.0', id: msg.id, ...reply };
}

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** How many messages one request may hold: each is answered, so an endless batch is endless work. */
const MAX_BATCH = 20;
const TOO_MANY = {
  jsonrpc: '2.0',
  id: null,
  error: { code: -32_600, message: `Too many messages in one batch: at most ${MAX_BATCH}` },
};
const isTooMany = (body: Body): boolean => Array.isArray(body) && body.length > MAX_BATCH;

/** Answers one JSON-RPC message or a batch of them; nothing for notifications alone. */
async function answerBody(o: McpOptions, body: Body, sources: Served): Promise<unknown> {
  if (!Array.isArray(body)) return answer(o, body, sources);
  const all = await Promise.all(body.map((m) => answer(o, m, sources)));
  const replies = all.filter((r) => r !== undefined);
  return replies.length === 0 ? undefined : replies;
}

export type McpHandler = {
  /** The response to one HTTP request (see ./mcpHttp.ts for the ones the dev server refuses). */
  respond: (req: Request, sources: McpSources) => Promise<Response>;
  /** The answer to one message that did not come over HTTP (stdio); `undefined`: none is due. */
  message: (text: string, sources: McpSources & { origin: string }) => Promise<unknown>;
};

const PARSE_ERROR = { jsonrpc: '2.0', id: null, error: { code: -32_700, message: 'Parse error' } };

export function mcpHandler(o: McpOptions): McpHandler {
  return {
    async respond(req, given) {
      const sources: Served = { ...given, origin: given.origin ?? new URL(req.url).origin };
      if (req.method === 'DELETE') return new Response(null, { status: 204 });
      if (wantsPage(req)) {
        const { origin, pathname } = new URL(req.url);
        const own = await toolsFor(o, given);
        return landingPage(
          `${origin}${pathname}`,
          own.map(({ mcpName, tool }) => ({ name: mcpName, tool })),
        );
      }
      // no server-sent events: the client then sends everything as POST
      if (req.method !== 'POST')
        return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
      const body = await readBody(Body, req);
      if (body === undefined) return json(PARSE_ERROR, 400);
      if (isTooMany(body)) return json(TOO_MANY, 400);
      const reply = await answerBody(o, body, sources);
      return reply === undefined ? new Response(null, { status: 202 }) : json(reply);
    },
    message(line, sources) {
      const body = readJson(Body, line);
      if (body === undefined) return Promise.resolve(PARSE_ERROR);
      return isTooMany(body) ? Promise.resolve(TOO_MANY) : answerBody(o, body, sources);
    },
  };
}
