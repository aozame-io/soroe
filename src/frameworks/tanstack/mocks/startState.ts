/** The request and the answer that the mocked server functions of TanStack Start read and write. */
export type State = {
  request: Request;
  responseHeaders: Headers;
  responseStatus: { code: number; text?: string | undefined } | undefined;
  cookies: Map<string, string>;
  sessionData: Record<string, unknown>;
};

const STATE = Symbol.for('soroe.tanstack.start-server.state');
const globals: Record<symbol, State | undefined> = globalThis;

function parseCookies(header: string | null): Map<string, string> {
  const cookies = new Map<string, string>();
  (header ?? '').split(';').forEach((segment) => {
    const [name = '', ...value] = segment.trim().split('=');
    if (name !== '') cookies.set(name, decodeURIComponent(value.join('=')));
  });
  return cookies;
}

export type CookieOptions = {
  path?: string;
  domain?: string;
  maxAge?: number;
  expires?: Date;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: string;
};

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    ...(typeof options.path === 'string' ? [`Path=${options.path}`] : []),
    ...(typeof options.domain === 'string' ? [`Domain=${options.domain}`] : []),
    ...(typeof options.maxAge === 'number' ? [`Max-Age=${String(options.maxAge)}`] : []),
    ...(options.expires instanceof Date ? [`Expires=${options.expires.toUTCString()}`] : []),
    ...(options.httpOnly === true ? ['HttpOnly'] : []),
    ...(options.secure === true ? ['Secure'] : []),
    ...(typeof options.sameSite === 'string' ? [`SameSite=${options.sameSite}`] : []),
  ].join('; ');
}

const newState = (request = new Request('http://localhost/')): State => ({
  request,
  responseHeaders: new Headers(),
  responseStatus: undefined,
  cookies: parseCookies(request.headers.get('cookie')),
  sessionData: {},
});

export function getState(): State {
  globals[STATE] ??= newState();
  return globals[STATE];
}

/** Runs `run` as the handling of `request`: headers, cookies and the session start anew. */
export async function withRequestState<T>(request: Request, run: () => T | Promise<T>): Promise<T> {
  const previous = globals[STATE];
  globals[STATE] = newState(request);
  try {
    return await run();
  } finally {
    globals[STATE] = previous;
  }
}

/** Before each story: no request, headers, cookies or session of the story before. */
export function resetState(): void {
  globals[STATE] = undefined;
}

function withResponseState(response: Response): Response {
  const state = getState();
  const headers = new Headers(response.headers);
  [...state.responseHeaders].forEach(([key, value]) => {
    if (key.toLowerCase() === 'set-cookie') headers.append(key, value);
    else headers.set(key, value);
  });
  return new Response(response.body, {
    status: state.responseStatus?.code ?? response.status,
    statusText: state.responseStatus?.text ?? response.statusText,
    headers,
  });
}

/** What a handler returned, as the response a server would send. */
export function toResponse(result: unknown): Response {
  if (result instanceof Response) return withResponseState(result);
  if (result === null || result === undefined) return withResponseState(new Response(null));
  return withResponseState(
    typeof result === 'string'
      ? new Response(result)
      : Response.json(result, { headers: { 'content-type': 'application/json' } }),
  );
}
