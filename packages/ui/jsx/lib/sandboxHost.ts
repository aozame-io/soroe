/**
 * The outer page of the sandbox of `runCode`. The function goes there as its source text, so nothing
 * from around it may be used: no imports, no names of this file.
 */

/** What the page around sends once: the code and what it may cost. */
export type Order = {
  code: string;
  values: Record<string, unknown>;
  maxLines: number;
  /** The HTML of the page the code runs in. */
  html?: string | undefined;
};

/** What the page around `hostInside` says about it. */
export type HostSetup = {
  /** The code runs in a page of its own, and not in a worker. */
  isPage: boolean;
  /** The `sandbox` attribute of that page. */
  sandbox: string;
  title: string;
  /** The nonce of the scripts that may run. */
  nonce: string;
  /** The text of the script that runs the code (sandboxInside.ts). */
  inside: string;
  /** What comes between that script and the HTML of the page. */
  head: string;
};

/**
 * The outer page: it holds the worker, or the page the code runs in, and passes messages on. The code
 * never runs in it. Its Content-Security-Policy also holds for what is inside, and its
 * `frame-src 'none'` is what keeps the inner page from going to another address.
 */
export function hostInside(setup: HostSetup): void {
  const { isPage, sandbox, title, nonce, inside, head } = setup;
  const app = parent;
  let left = Infinity;
  let isAsked = false;
  let post: ((data: unknown) => void) | undefined;
  let end: (() => void) | undefined;
  const tell = (data: unknown): void => app.postMessage(data, '*');
  // The code can send more than its lines, past what counts them. The app is not to be flooded
  const onInner = (data: unknown): void => {
    const kind: unknown =
      typeof data === 'object' && data !== null ? Reflect.get(data, 'kind') : undefined;
    if (kind === 'alive') {
      if (isAsked) tell(data);
      isAsked = false;
      return;
    }
    left -= 1;
    if (left >= 0) tell(data);
    else if (left === -1) {
      end?.();
      tell({ kind: 'flood' });
    }
  };
  const startWorker = (order: Order): void => {
    const file = URL.createObjectURL(new Blob([inside], { type: 'text/javascript' }));
    try {
      const worker = new Worker(file);
      let isHere = false;
      end = () => worker.terminate();
      worker.addEventListener('message', ({ data }: MessageEvent<unknown>) => {
        if (isHere) onInner(data);
        // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker has none to name
        else worker.postMessage(order);
        isHere = true;
      });
      // The code's own errors are told from inside: before that, it is a worker that may not start
      worker.addEventListener('error', () => {
        if (!isHere) tell({ kind: 'blocked' });
      });
    } catch {
      tell({ kind: 'blocked' });
    }
  };
  const startPage = (order: Order): void => {
    const page = document.createElement('iframe');
    page.setAttribute('sandbox', sandbox);
    page.referrerPolicy = 'no-referrer';
    page.title = title;
    // First, so that HTML that is not closed cannot swallow it
    const script = `<script nonce="${nonce}">${inside.replaceAll('</', String.raw`<\/`)}</script>`;
    page.srcdoc = `<!doctype html>${script}${head}${order.html ?? ''}`;
    let isHere = false;
    end = () => page.remove();
    post = (data) => page.contentWindow?.postMessage(data, '*');
    addEventListener('message', ({ source, data }: MessageEvent<unknown>) => {
      if (source !== page.contentWindow || source === null) return;
      if (isHere) onInner(data);
      else post?.(order);
      isHere = true;
    });
    document.body.append(page);
  };
  addEventListener('message', ({ source, data }: MessageEvent<unknown>) => {
    if (source !== app) return;
    if (data === 'ask') {
      isAsked = true;
      post?.(data);
      return;
    }
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the app is the parent of this page
    const order = data as Order;
    left = order.maxLines + 100;
    if (isPage) startPage(order);
    else startWorker(order);
  });
  tell({ kind: 'hello' });
}
