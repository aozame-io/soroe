/**
 * The text of the page's stylesheets. The text, not `cssRules`: a browser drops what it does not know
 * from those, which is just what the check looks for.
 */

export type Root = Document | ShadowRoot;

/** The document and every open shadow root under it. */
export function rootsOf(root: Root): Root[] {
  const inner = [...root.querySelectorAll('*')].flatMap(({ shadowRoot }) =>
    shadowRoot === null ? [] : rootsOf(shadowRoot),
  );
  return [root, ...inner];
}

const fetched = new Map<string, Promise<string>>();

async function download(href: string): Promise<string> {
  const response = await fetch(href);
  return response.ok ? response.text() : '';
}

function textOfFile(href: string): Promise<string> {
  // The dev server keeps a stylesheet's address when its contents change
  if (process.env.NODE_ENV === 'development') return download(href);
  const known = fetched.get(href);
  if (known !== undefined) return known;
  const text = download(href);
  fetched.set(href, text);
  return text;
}

/** What the browser kept: all there is for `insertRule()` (CSS-in-JS in production) and `new CSSStyleSheet()`. */
function textOfRules(sheet: CSSStyleSheet): string {
  try {
    return [...sheet.cssRules].map((rule) => rule.cssText).join('\n');
  } catch {
    // Another origin's (a font service, a CDN): not the project's code, and not readable
    return '';
  }
}

async function textOf(sheet: CSSStyleSheet): Promise<string> {
  const { href, ownerNode } = sheet;
  const text =
    href !== null && new URL(href).origin === location.origin
      ? await textOfFile(href).catch(() => '')
      : (ownerNode?.textContent ?? '');
  return text.trim() === '' ? textOfRules(sheet) : text;
}

export const styleTexts = (root: Root): Promise<string[]> =>
  Promise.all([...root.styleSheets, ...root.adoptedStyleSheets].map(textOf));
