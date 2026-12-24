/** A file of an app for pack.test.ts, a browser for its pages, and what it looks for in them. */

/** A file of the user, for one framework. */
export const small = (
  framework: string,
): string => `/** @jsxImportSource ${framework}${framework === 'hono' ? '/jsx' : ''} */
import { Button, UiProvider } from '@soroe/ui/${framework}';
export const page = (nonce?: string, styles = true) => (
  <html lang="en"><head><title>t</title></head><body>
    <UiProvider {...(nonce === undefined ? {} : { nonce })} styles={styles}><Button tone="primary">Go</Button></UiProvider>
  </body></html>
);
`;

export function openView(): Bun.WebView {
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  return new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
}

/** The rules of the page that are there more than once. */
export const TWICE = `(() => {
  const seen = new Map();
  const walk = (rules, around) => {
    for (const rule of rules) {
      const inner = around + (rule.conditionText ?? rule.name ?? '');
      if (rule.selectorText !== undefined) {
        const key = inner + rule.cssText;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      } else if (rule.cssRules) walk(rule.cssRules, inner);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules, '');
  return JSON.stringify([seen.size, [...seen].filter(([, n]) => n > 1).map(([key]) => key)]);
})()`;
