/**
 * Storybook's `simulatePageLoad` / `simulateDOMContentLoaded` (`storybook/preview-api`), ported from
 * `preview-web/simulate-pageload.ts`: a story given as an HTML string gets its `<script>` tags run
 * (in order, as a page load would) and then a `DOMContentLoaded` event. The HTML renderer calls it;
 * renderers of other frameworks import it from `storybook/preview-api` too.
 */
const RUN_SCRIPT_TYPES = new Set([
  'application/javascript',
  'application/ecmascript',
  'application/x-ecmascript',
  'application/x-javascript',
  'text/ecmascript',
  'text/javascript',
  'text/javascript1.0',
  'text/javascript1.1',
  'text/javascript1.2',
  'text/javascript1.3',
  'text/javascript1.4',
  'text/javascript1.5',
  'text/jscript',
  'text/livescript',
  'text/x-ecmascript',
  'text/x-javascript',
  'module',
]);
const SCRIPTS_ROOT_ID = 'scripts-root';

export function simulateDOMContentLoaded(): void {
  document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true, cancelable: true }));
}

function insertScript(script: HTMLScriptElement, done: () => void, root: HTMLElement): void {
  const el = document.createElement('script');
  el.type = script.type === 'module' ? 'module' : 'text/javascript';
  if (script.src === '') el.textContent = script.textContent;
  else {
    el.addEventListener('load', done);
    el.addEventListener('error', done);
    el.src = script.src;
  }
  root.append(el);
  script.remove();
  if (script.src === '') done();
}

/** Runs the `<script>` tags in `container` one after another, then fires `DOMContentLoaded`. */
export function simulatePageLoad(container: Element): void {
  let root = document.querySelector<HTMLElement>(`#${SCRIPTS_ROOT_ID}`);
  if (root === null) {
    root = document.createElement('div');
    root.id = SCRIPTS_ROOT_ID;
    document.body.append(root);
  } else root.replaceChildren();
  const scriptsRoot = root;
  const scripts = [...container.querySelectorAll('script')].filter((s) => {
    const type = s.getAttribute('type');
    return type === null || RUN_SCRIPT_TYPES.has(type);
  });
  const next = (i: number): void => {
    const script = scripts[i];
    if (script === undefined) simulateDOMContentLoaded();
    else
      insertScript(
        script,
        () => {
          next(i + 1);
        },
        scriptsRoot,
      );
  };
  next(0);
}
