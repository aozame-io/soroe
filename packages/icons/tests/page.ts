/** A page of Chrome for the tests that look at what is drawn. */
export function chrome(): Bun.WebView {
  const path = process.env['BUN_CHROME_PATH'];
  return new Bun.WebView({
    backend: {
      type: 'chrome',
      url: false,
      argv: process.getuid?.() === 0 ? ['--no-sandbox'] : [],
      ...(path === undefined || path === '' ? {} : { path }),
    },
    width: 400,
    height: 300,
  });
}
