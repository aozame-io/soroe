import { beforeAll } from 'bun:test';

/**
 * Start Chrome once before the tests of a file. On a fresh CI machine the first start reads Chrome
 * from a cold disk and can take longer than the 5 s a test gets; later starts take well under a second.
 */
export function warmChrome(): void {
  beforeAll(async () => {
    const path = process.env['BUN_CHROME_PATH'];
    const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
    const view = new Bun.WebView({
      backend:
        path === undefined || path === ''
          ? { type: 'chrome', url: false, argv }
          : { type: 'chrome', url: false, path, argv },
    });
    await view.navigate('about:blank');
    view.close();
  }, 60_000);
}
