import { expect, test } from 'bun:test';

import {
  hostRefusal,
  isAllowedHost,
  isOwnJsonRequest,
  isOwnOrigin,
  readableBy,
  type HostRules,
} from '../../src/shared/request/hosts';

const LOCAL: HostRules = { allowed: [] };
const req = (headers: Record<string, string>, method = 'GET'): Request =>
  new Request('http://localhost:6006/x', { method, headers });

test('this machine, addresses, the --host name and the listed names are allowed hosts', () => {
  ['localhost', 'LOCALHOST', 'localhost.', 'app.localhost', '127.0.0.1', '[::1]'].forEach(
    (name) => {
      expect(isAllowedHost(name, LOCAL)).toBe(true);
    },
  );
  // an address cannot be pointed elsewhere by a website
  ['192.168.1.20', '10.0.0.5', '[fe80::1]'].forEach((name) => {
    expect(isAllowedHost(name, LOCAL)).toBe(true);
  });
  ['evil.example', 'localhost.evil.example', 'notlocalhost', '127.0.0.1.evil.example'].forEach(
    (name) => {
      expect(isAllowedHost(name, LOCAL)).toBe(false);
    },
  );
  expect(isAllowedHost('my-mac.local', { host: 'my-mac.local', allowed: [] })).toBe(true);
  const listed: HostRules = { allowed: ['catalog.example.com', '.corp.example'] };
  expect(isAllowedHost('catalog.example.com', listed)).toBe(true);
  expect(isAllowedHost('Catalog.Example.com.', listed)).toBe(true);
  expect(isAllowedHost('x.catalog.example.com', listed)).toBe(false);
  expect(isAllowedHost('corp.example', listed)).toBe(true);
  expect(isAllowedHost('a.b.corp.example', listed)).toBe(true);
  expect(isAllowedHost('evilcorp.example', listed)).toBe(false);
  expect(isAllowedHost('evil.example', { allowed: true })).toBe(true);
});

test('a request under a foreign name is refused whatever it asks for (DNS rebinding)', async () => {
  const rebound = req({ host: 'evil.example:6006' });
  const refused = hostRefusal(rebound, LOCAL);
  expect(refused?.status).toBe(403);
  expect(await refused?.text()).toContain('core.allowedHosts');
  expect(hostRefusal(rebound, LOCAL, 'never')?.status).toBe(403);
  expect(hostRefusal(req({ host: 'bad host' }), LOCAL)?.status).toBe(403);
  expect(hostRefusal(rebound, { allowed: ['evil.example'] })).toBeUndefined();
  expect(hostRefusal(req({ host: 'localhost:6006' }), LOCAL)).toBeUndefined();
  // no Host at all: not a browser
  expect(hostRefusal(req({}), LOCAL)).toBeUndefined();
});

test('only the catalog itself may send a request that changes something', () => {
  const host = 'localhost:6006';
  const from = (origin: string | undefined, method = 'POST'): Request =>
    req(origin === undefined ? { host } : { host, origin }, method);
  expect(hostRefusal(from('http://localhost:6006'), LOCAL)).toBeUndefined();
  expect(hostRefusal(from(undefined), LOCAL)).toBeUndefined(); // a command line tool
  [
    'https://evil.example',
    'http://localhost:3000',
    'http://127.0.0.1:6006',
    'null',
    'nonsense',
  ].forEach((origin) => {
    expect(hostRefusal(from(origin), LOCAL)?.status).toBe(403);
  });
  // reading is left to CORS, except where told (the dev socket)
  expect(hostRefusal(from('https://evil.example', 'GET'), LOCAL)).toBeUndefined();
  expect(hostRefusal(from('https://evil.example', 'GET'), LOCAL, 'always')?.status).toBe(403);
  expect(hostRefusal(from('https://evil.example'), LOCAL, 'never')).toBeUndefined();
  ['PUT', 'DELETE', 'PATCH'].forEach((method) => {
    expect(hostRefusal(from('https://evil.example', method), LOCAL)?.status).toBe(403);
  });
});

test('behind a proxy, the listed name is the catalog too, with or without TLS', () => {
  const rules: HostRules = { allowed: ['catalog.example.com'] };
  // the proxy kept the Host, and added TLS
  expect(
    isOwnOrigin(req({ host: 'catalog.example.com', origin: 'https://catalog.example.com' }), rules),
  ).toBe(true);
  // the proxy wrote its own Host
  expect(
    isOwnOrigin(req({ host: 'localhost:6006', origin: 'https://catalog.example.com' }), rules),
  ).toBe(true);
  expect(
    isOwnOrigin(req({ host: 'localhost:6006', origin: 'https://other.example.com' }), rules),
  ).toBe(false);
  // `true` stops the check of the Host, not this one
  expect(
    isOwnOrigin(req({ host: 'localhost:6006', origin: 'https://evil.example' }), { allowed: true }),
  ).toBe(false);
  expect(
    isOwnJsonRequest(
      req(
        {
          host: 'localhost:6006',
          origin: 'https://catalog.example.com',
          'content-type': 'application/json',
        },
        'POST',
      ),
      rules,
    ),
  ).toBe(true);
});

test('a JSON request counts only with the JSON content type', () => {
  const own = { host: 'localhost:6006', origin: 'http://localhost:6006' };
  expect(
    isOwnJsonRequest(req({ ...own, 'content-type': 'application/json; charset=utf-8' }, 'POST')),
  ).toBe(true);
  expect(isOwnJsonRequest(req({ ...own, 'content-type': 'APPLICATION/JSON' }, 'POST'))).toBe(true);
  // types a form of another site can send
  [
    'text/plain',
    'application/x-www-form-urlencoded',
    'application/jsonp',
    'text/plain; application/json',
  ].forEach((type) => {
    expect(isOwnJsonRequest(req({ ...own, 'content-type': type }, 'POST'))).toBe(false);
  });
  expect(isOwnJsonRequest(req(own, 'POST'))).toBe(false);
  expect(
    isOwnJsonRequest(
      req(
        { host: own.host, origin: 'https://evil.example', 'content-type': 'application/json' },
        'POST',
      ),
    ),
  ).toBe(false);
  // made without a Host (a test, a tool): the URL says where it goes
  expect(
    isOwnJsonRequest(
      new Request('http://localhost/x', {
        method: 'POST',
        headers: { origin: 'http://localhost', 'content-type': 'application/json' },
      }),
    ),
  ).toBe(true);
});

test('files for composing are readable by pages of this machine and of the listed hosts', () => {
  const host = 'localhost:6006';
  const allow = (origin: string, rules: HostRules = LOCAL): string | undefined =>
    readableBy(req({ host, origin }), rules)['access-control-allow-origin'];
  expect(allow('http://localhost:7007')).toBe('http://localhost:7007');
  expect(allow('http://127.0.0.1:7007')).toBe('http://127.0.0.1:7007');
  expect(allow('https://evil.example')).toBeUndefined();
  expect(allow('http://192.168.1.66')).toBeUndefined();
  expect(allow('null')).toBeUndefined();
  expect(allow('https://docs.example.com', { allowed: ['.example.com'] })).toBe(
    'https://docs.example.com',
  );
  expect(allow('https://evil.example', { allowed: true })).toBe('https://evil.example');
  expect(readableBy(req({ host }), LOCAL)).toEqual({ vary: 'Origin' });
  expect(readableBy(req({ host, origin: 'https://evil.example' }), LOCAL)).toEqual({
    vary: 'Origin',
  });
});
