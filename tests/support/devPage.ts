/** A story on the real `soroe dev`, in Chrome. */
import { join } from 'node:path';

const CLI = join(import.meta.dir, '../../src/cli.ts');

/** The text of `#msg` once it is `text`; what it shows after 10 s otherwise. */
export async function shown(view: Bun.WebView, text: string): Promise<string | undefined> {
  const deadline = Date.now() + 10_000;
  // oxlint-disable-next-line no-restricted-syntax -- ページの変化を順番にポーリングするため
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const now = await view.evaluate<string | undefined>(
      'document.querySelector("#msg")?.textContent',
    );
    if (now === text || Date.now() > deadline) return now;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(20);
  }
}

/** Waits until the dev server answers. */
async function answers(url: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  // oxlint-disable-next-line no-restricted-syntax -- 起動するまで順番に待つため
  for (;;) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await fetch(url);
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.sleep(50);
    }
  }
}

/** Starts the dev server of the project at `root` and opens the story `id`. */
export async function openDev(
  root: string,
  port: number,
  id: string,
): Promise<{ view: Bun.WebView; stop: () => Promise<void> }> {
  // The CLI, not startDevServer: Bun reads the plugins from the bunfig of the process
  const server = Bun.spawn([process.execPath, CLI, 'dev', '-p', String(port)], {
    cwd: root,
    stdout: 'ignore',
    stderr: 'inherit',
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
  });
  const stop = async (): Promise<void> => {
    view.close();
    server.kill();
    await server.exited;
  };
  try {
    const page = `http://localhost:${String(port)}/iframe.html?id=${id}`;
    await answers(page);
    await view.navigate(page);
  } catch (error) {
    await stop();
    throw error;
  }
  return { view, stop };
}
