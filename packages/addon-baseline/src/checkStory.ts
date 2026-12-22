/** Checks the story on screen: its stylesheets, its elements, and the web APIs of the files it imports. */
import { checkSheet, checkStyle, type Matches } from './checkCss';
import { createLookup, type Lookup } from './lookup';
import type { BaselineManifest, Use } from './shared';
import { type Root, rootsOf, styleTexts } from './styleSheets';

/** soroe's own elements in the canvas, as the accessibility check leaves them out. */
const OWN = '#docs-root, #error-display, #storybook-highlights-root';
const IGNORED = 'script, style, link, meta, title, template';

const isOwn = (el: Element): boolean => el.closest(OWN) !== null;

/** Whether a selector finds an element of the story. One the browser cannot read is assumed to. */
function matcher(root: Root): Matches {
  const known = new Map<string, boolean>();
  const find = (selector: string): boolean => {
    // The host is outside the root it styles
    if (root instanceof ShadowRoot && selector.includes(':host')) return true;
    try {
      if (/^(?::root|html|body)$/u.test(selector)) return true;
      for (const el of root.querySelectorAll(selector)) if (!isOwn(el)) return true;
      return false;
    } catch {
      return true;
    }
  };
  return (selector) => {
    const found = known.get(selector) ?? find(selector);
    known.set(selector, found);
    return found;
  };
}

function elementUses(el: Element, lookup: Lookup): Use[] {
  const tag = el.localName;
  const base = `${el.namespaceURI === 'http://www.w3.org/2000/svg' ? 'svg' : 'html'}.elements.${tag}`;
  const uses: Use[] = [];
  const add = (key: string, code: string, selector: string): boolean => {
    if (!lookup.has(key)) return false;
    uses.push({ kind: 'html', key, code, selector });
    return true;
  };
  add(base, `<${tag}>`, tag);
  for (const { name, value } of el.attributes) {
    if (name === 'style') {
      uses.push(...checkStyle(value, `${tag}[style]`, lookup));
      continue;
    }
    const selector = `${tag}[${CSS.escape(name)}]`;
    const code = `<${tag} ${name}>`;
    const withValue = `<${tag} ${name}="${value}">`;
    const exact = `${selector.slice(0, -1)}="${CSS.escape(value)}"]`;
    const attribute = [`${base}.${name}`, `html.global_attributes.${name}`];
    for (const key of attribute) {
      add(key, code, selector);
      if (!add(`${key}.${value}`, withValue, exact)) add(`${key}_${value}`, withValue, exact);
    }
  }
  return uses;
}

const scriptUses = (importPath: string, { stories, files }: BaselineManifest): Use[] =>
  (stories[importPath] ?? []).flatMap((file) =>
    (files[file] ?? []).map(([key, code, detected]): Use => {
      const cover = detected ? 'detected' : undefined;
      return { kind: 'js', key, code, file, cover };
    }),
  );

export async function checkStory(
  doc: Document,
  importPath: string,
  manifest: BaselineManifest,
): Promise<Use[]> {
  const lookup = createLookup(manifest.keys);
  const perRoot = await Promise.all(
    rootsOf(doc).map(async (root) => {
      const matches = matcher(root);
      const texts = await styleTexts(root);
      const elements = (root instanceof Document ? root.body : root).querySelectorAll('*');
      const styled = texts.flatMap((text) => checkSheet(text, matches, lookup));
      const shown = [...elements].filter((el) => !el.matches(IGNORED) && !isOwn(el));
      styled.push(...shown.flatMap((el) => elementUses(el, lookup)));
      return styled;
    }),
  );
  return [...perRoot.flat(), ...scriptUses(importPath, manifest)];
}
