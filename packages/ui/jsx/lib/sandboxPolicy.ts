/** What the code of `runCode` may do: the page that is put around it, and the rules written into it. */
import { hostInside, type HostSetup } from './sandboxHost';
import { codeInside, type InsideSetup } from './sandboxInside';
import { textOf } from './sandboxText';

/** What the code may do that it may not do by itself. Without any of these it is held the most. */
export type CodeAllow = {
  /**
   * Requests: to any address (`true`), or to these origins only: `['https://api.example.com']`. It is
   * for `fetch`, pictures, styles, and scripts taken with `import()`. A page (`html`) may load scripts
   * with `true` only: from a list, they would open a way past the list.
   */
  network?: boolean | readonly string[];
  /** `alert`, `confirm` and `prompt`. They hold the whole app until they are answered. */
  dialogs?: boolean;
  /** Links and `window.open` may open a new tab. It can go to any address, whatever `network` says. */
  popups?: boolean;
  /** Links may save files. */
  downloads?: boolean;
};

const ORIGIN = /^(?:https?|wss?):\/\/(?:\*\.)?[\w.-]+(?::(?:\d+|\*))?$/iu;

/** The addresses for the rules. What is no origin would be read as another rule, or as none. */
function sourcesOf(network: CodeAllow['network']): string[] {
  if (network === true) return ['*'];
  if (network === undefined || network === false) return [];
  network.forEach((origin) => {
    if (!ORIGIN.test(origin))
      throw new TypeError(`allow.network takes origins such as https://api.example.com: ${origin}`);
  });
  return [...network];
}

/**
 * The Content-Security-Policies for the outer page, and with it for all that is inside. Both hold.
 *
 * The first names the one script that may run by its nonce, so that no page the code makes can run
 * any. But what that script starts has the nonce too, and `import()` would then load from anywhere:
 * the second one knows no nonce, and stops it.
 */
export function policiesOf(allow: CodeAllow, isPage: boolean, nonce: string): string[] {
  const network = sourcesOf(allow.network);
  const rule = (name: string, ...own: string[]): string => {
    const all = [...own, ...network];
    return `${name} ${all.length === 0 ? "'none'" : all.join(' ')}`;
  };
  const workers = `worker-src ${isPage ? "'none'" : 'blob:'}`;
  const first = [
    "default-src 'none'",
    rule('script-src', `'nonce-${nonce}'`, "'unsafe-eval'"),
    workers,
    rule('connect-src', 'data:', 'blob:'),
    rule('img-src', 'data:', 'blob:'),
    rule('media-src', 'data:', 'blob:'),
    rule('font-src', 'data:'),
    rule('style-src', "'unsafe-inline'"),
    // Neither a form nor the page itself goes to another address: that would be a request too
    "form-action 'none'",
    "frame-src 'none'",
  ].join('; ');
  // Without its own rule for workers, the one for scripts would count for them
  const second = [rule('script-src', "'unsafe-inline'", "'unsafe-eval'"), workers].join('; ');
  return [first, second];
}

/**
 * The start of the page the code runs in, after the script that runs it: one more policy, without that
 * script's nonce. The code can read the nonce (a `securitypolicyviolation` event tells the policies),
 * and with it, or with a script from a listed origin, a frame of its own could run scripts: a fresh
 * window with the WebRTC that is taken away from this one. So no other script runs here at all, unless
 * every address is open anyway. `eval` goes on: it stays in this window.
 */
export const pageHead = (allow: CodeAllow): string =>
  `<meta http-equiv="Content-Security-Policy" content="script-src 'unsafe-eval'${allow.network === true ? ' *' : ''}">` +
  // `<a href="#part">` stays in the page. By the address of the outer page it would lead out of it
  '<base href="about:srcdoc">';

/**
 * The `sandbox` attribute. Never `allow-same-origin`: the page would have the app's own origin, and
 * could reach its storage and take the sandbox off. Forms are allowed for their events; the policy
 * lets none of them be sent.
 */
export function flagsOf({ dialogs, popups, downloads }: CodeAllow): string {
  return [
    'allow-scripts',
    'allow-forms',
    ...(dialogs === true ? ['allow-modals'] : []),
    ...(popups === true ? ['allow-popups'] : []),
    ...(downloads === true ? ['allow-downloads'] : []),
  ].join(' ');
}

const createNonce = (): string =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

/** An app's build may give functions their names back with a helper, which is not there inside. */
const NAMES = 'var __name = (it) => it; ';

/** The outer page. What it needs is written into it: no request brings it, so it works offline too. */
export function hostHtml(allow: CodeAllow, isPage: boolean, title: string): string {
  const nonce = createNonce();
  const own: InsideSetup = {
    isPage,
    isOpen: allow.network === true,
  };
  const inside = `${NAMES}(${String(codeInside)})(${JSON.stringify(own)}, ${String(textOf)})`;
  const setup: HostSetup = {
    isPage,
    sandbox: flagsOf(allow),
    title,
    nonce,
    inside,
    head: pageHead(allow),
  };
  const script = `${NAMES}(${String(hostInside)})(${JSON.stringify(setup)})`;
  return [
    '<!doctype html>',
    ...policiesOf(allow, isPage, nonce).map(
      (policy) => `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
    ),
    // Else the pages inside could read the app's address, with what is in it
    '<base href="https://sandbox.invalid/">',
    '<style>html, body, iframe { display: block; width: 100%; height: 100%; margin: 0; border: 0 }</style>',
    `<body><script nonce="${nonce}">${script.replaceAll('</', String.raw`<\/`)}</script>`,
  ].join('');
}
