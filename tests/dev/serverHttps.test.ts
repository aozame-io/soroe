/** `soroe dev --https`: the server and the preview, which the server gets from itself. */
import { afterAll, beforeAll, expect, mock, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { tlsOptions } from '../../src/server/cli/cliOptions';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';
import { previewPage } from '../../src/server/dev/devPages';
import { startDevServer } from '../../src/server/dev/server';

const noOpenssl = Bun.which('openssl') === null;
const KEY = ['-newkey', 'rsa:2048', '-nodes'];

let dir = '';
const at = (name: string): string => join(dir, name);

function openssl(...args: string[]): void {
  const made = Bun.spawnSync(['openssl', ...args], { stdout: 'ignore', stderr: 'ignore' });
  expect(made.exitCode).toBe(0);
}

/** A certificate that signs itself: `<name>.pem` and `<name>.key`. */
const selfSigned = (name: string, host: string): void => {
  const out = ['-keyout', at(`${name}.key`), '-out', at(`${name}.pem`)];
  openssl('req', '-x509', ...KEY, '-subj', `/CN=${host}`, ...out);
};

/** What a browser that trusts the certificate gets. */
async function open(name: string, port: number, paths: string[]): Promise<Response[]> {
  const server = await startDevServer({
    cwd: dir,
    renderer: 'vanilla',
    host: '127.0.0.1',
    port,
    tls: tlsOptions({ 'ssl-cert': at(`${name}.pem`), 'ssl-key': at(`${name}.key`) }),
  });
  try {
    expect(server.url).toBe(`https://127.0.0.1:${String(server.server.port)}/`);
    return await Promise.all(
      paths.map((path) => fetch(server.url + path, { tls: { rejectUnauthorized: false } })),
    );
  } finally {
    await server.close();
  }
}

beforeAll(async () => {
  spyOn(console, 'log').mockImplementation(() => undefined);
  dir = await mkdtemp(join(tmpdir(), 'soroe-https-'));
  await Bun.write(
    at('src/Hello.stories.ts'),
    "export default {};\nexport const World = { render: () => 'hi' };\n",
  );
  if (!noOpenssl) selfSigned('ca', 'ca');
});

afterAll(async () => {
  mock.restore();
  await rm(dir, { recursive: true, force: true });
});

test.skipIf(noOpenssl)('serves over TLS with a certificate that signs itself', async () => {
  selfSigned('self', 'localhost');
  const answers = await open('self', 16_241, ['index.json', 'iframe.html']);
  expect(answers.map((r) => r.status)).toEqual([200, 200]);
});

/** `<name>.pem` and `<name>.key` for `a.example`, signed by an authority of our own. */
const signed = (name: string, days: string): void => {
  const csr = ['-keyout', at(`${name}.key`), '-out', at(`${name}.csr`)];
  openssl('req', ...KEY, '-subj', '/CN=a.example', ...csr);
  const signer = ['-CA', at('ca.pem'), '-CAkey', at('ca.key'), '-set_serial', '1', '-days', days];
  openssl('x509', '-req', '-in', at(`${name}.csr`), ...signer, '-out', at(`${name}.pem`));
};

test.skipIf(noOpenssl)('a certificate for another name, from an unknown authority', async () => {
  signed('own', '30');
  const [preview] = await open('own', 16_243, ['iframe.html']);
  expect(preview?.status).toBe(200);
});

/** What the server of the certificate `given` makes of one on its port that shows `shown`. */
async function ask(given: string, shown: string): Promise<Response> {
  const files = (name: string) =>
    tlsOptions({ 'ssl-cert': at(`${name}.pem`), 'ssl-key': at(`${name}.key`) });
  const preview = await previewPage(() => ({}) as ResolvedConfig, files(given));
  using server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    tls: files(shown),
    fetch: () => new Response(),
  });
  return await preview.respond(new Request('https://127.0.0.1/iframe.html'), server as never);
}

test.skipIf(noOpenssl)('an expired certificate: the preview says what to do', async () => {
  signed('old', '-1');
  await expect(ask('old', 'old')).rejects.toThrow('The certificate of --ssl-cert has expired.');
});

test.skipIf(noOpenssl)('a file with the authority in it: only the certificate itself', async () => {
  signed('chain', '30');
  signed('stranger', '30');
  const own = await Bun.file(at('chain.pem')).text();
  await Bun.write(at('chain.pem'), own + (await Bun.file(at('ca.pem')).text()));
  const answer = await ask('chain', 'chain');
  expect(answer.status).toBe(200);
  await expect(ask('chain', 'stranger')).rejects.toThrow();
});
