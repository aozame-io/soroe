/** Formats an edited story file the way the project formats it. */
import { dirname } from 'node:path';

import { isRecord } from '../guards';

type Prettier = {
  resolveConfig: (file: string, options?: { editorconfig: boolean }) => Promise<unknown>;
  format: (code: string, options: Record<string, unknown>) => Promise<string>;
};

function isPrettier(value: unknown): value is Prettier {
  return (
    isRecord(value) &&
    typeof value['resolveConfig'] === 'function' &&
    typeof value['format'] === 'function'
  );
}

/**
 * The project's Prettier, with its configuration, like Storybook. Without Prettier or a Prettier
 * configuration (an `.editorconfig` alone does not count: projects with another formatter have one
 * too) the code stays as it is: Prettier's defaults would restyle the whole file.
 */
export async function formatLikeProject(file: string, code: string): Promise<string> {
  try {
    const prettier: unknown = await import(await Bun.resolve('prettier', dirname(file)));
    if (!isPrettier(prettier)) return code;
    const own = await prettier.resolveConfig(file);
    if (!isRecord(own)) return code;
    const config = await prettier.resolveConfig(file, { editorconfig: true });
    return await prettier.format(code, { ...(isRecord(config) ? config : own), filepath: file });
  } catch {
    return code;
  }
}
