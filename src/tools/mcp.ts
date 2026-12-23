/**
 * The dev server's MCP endpoint (`/mcp`), like Storybook 11's `@storybook/addon-mcp`: the same
 * tools as `soroe tools`, named as MCP tools (`docs-list`, `docs-show`, `docs-show-story`), over
 * MCP's Streamable HTTP transport (./mcpProtocol.ts). Every tool call reads the catalog as it is now.
 */
import { VERSION } from '../build/builder';
import { docsToolset } from './docs';
import { inspectToolset } from './inspect';
import { DOCS_INSTRUCTIONS, mcpHandler, type McpSources } from './mcpProtocol';
import { reviewToolset } from './review';
import { storiesToolset } from './stories';
import { testToolset } from './testRun';

const handler = mcpHandler({
  toolsets: [storiesToolset, reviewToolset, testToolset, docsToolset, inspectToolset],
  instructions: DOCS_INSTRUCTIONS,
  version: VERSION,
});

/** The response of `/mcp` to one HTTP request (see ./mcpHttp.ts for the ones it refuses). */
export const mcpResponse = (req: Request, sources: McpSources): Promise<Response> =>
  handler.respond(req, sources);
