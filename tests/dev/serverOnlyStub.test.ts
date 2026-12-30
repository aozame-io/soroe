/** Modules that only a server may load, as stubs in the catalog (src/compile/frameworks/serverOnlyStub.ts). */
import { describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- プロジェクトの Vite を、モジュールの形のまま渡す
import * as realVite from 'vite';

import { SERVER_ONLY, serverOnlyStub } from '../../src/compile/frameworks/serverOnlyStub';

const vite: Record<string, unknown> = { ...realVite };

describe('server-only modules', () => {
  test("which files are the server's", () => {
    [
      '/app/db.server.ts',
      '/app/a.server.mjs',
      '/app/.server/db.ts',
      String.raw`C:\app\.server\db.ts`,
    ].forEach((id) => {
      expect(SERVER_ONLY.test(id)).toBe(true);
    });
    ['/app/server.ts', '/app/db.server.css', '/app/server/db.ts', '/app/db.client.ts'].forEach(
      (id) => {
        expect(SERVER_ONLY.test(id)).toBe(false);
      },
    );
  });

  test('each export is a spy that throws when it is called', async () => {
    const code = await serverOnlyStub(
      vite,
      `import { Pool } from 'pg'; export const db = new Pool(); export async function find() {}
       export default db; export type Row = { id: string };`,
      '/app/db.server.ts',
    );
    expect(code).not.toContain("'pg'");
    const stub = (await import(`data:text/javascript,${encodeURIComponent(code)}`)) as Record<
      string,
      { getMockName: () => string } & (() => unknown)
    >;
    expect(Object.keys(stub).toSorted()).toEqual(['db', 'default', 'find']);
    expect(stub['find']?.getMockName()).toBe('find');
    expect(() => stub['find']?.()).toThrow(
      '[soroe] Tried to call the server-only export "find" of "/app/db.server.ts" in the browser.',
    );
    expect(() => stub['default']?.()).toThrow('"default"');
  });

  test('a module that does not parse has no exports', async () => {
    const code = await serverOnlyStub(vite, 'export const = ;', '/app/db.server.ts');
    expect(code).not.toMatch(/^export /mu);
  });
});
