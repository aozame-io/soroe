/** The files the test widget keeps in the cache folder: its checkboxes, and the coverage report. */
import { join } from 'node:path';

import { log } from '../../shared/log';
import { readBody } from '../../shared/model/read';
import { TestConfigModel } from '../../shared/status/pageMessages';
import { INITIAL_STATE, type TestConfig } from '../../shared/status/testWidgetState';
import type { ResolvedConfig } from '../config/resolvedConfig';

const settingsFile = (config: ResolvedConfig): Bun.BunFile =>
  Bun.file(join(config.cacheDir, 'test-widget.json'));
export const coverageDir = (config: ResolvedConfig): string => join(config.cacheDir, 'coverage');

/** The checkboxes survive a restart of the server, as in Storybook. */
export const readSettings = async (config: ResolvedConfig): Promise<TestConfig> =>
  // never saved, or unreadable
  (await readBody(TestConfigModel, settingsFile(config))) ?? INITIAL_STATE.config;

export async function saveSettings(config: ResolvedConfig, settings: TestConfig): Promise<void> {
  try {
    await Bun.write(settingsFile(config), JSON.stringify(settings));
  } catch (error) {
    log.warn(`could not save the test settings: ${String(error)}`);
  }
}

/** `/coverage/*`: the report of the last run with coverage. */
export async function coverageResponse(
  config: ResolvedConfig,
  pathname: string,
): Promise<Response | undefined> {
  const name = /^\/coverage\/(?<name>[\w-]+\.html)$/u.exec(pathname)?.groups?.['name'];
  if (name === undefined) return undefined;
  const file = Bun.file(join(coverageDir(config), name));
  if (!(await file.exists())) return undefined;
  return new Response(file, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
