/** Less, compiled with the project's own `less`, as Vite does for Storybook. */
import { dirname } from 'node:path';

import { isRecord, stringArray, stringOr } from '../../shared/guards';
import { missingCompiler, projectCompiler } from './compilers';
import type { CompiledCss, StyleSource } from './languages';
import { findLess } from './resolve';
import { styleSettings, withAdditionalData } from './settings';

type LoadedFile = { filename: string; contents: string };
type LoadFile = (
  name: string,
  dir: string,
  options: Record<string, unknown>,
  ...rest: unknown[]
) => Promise<LoadedFile>;
type FileManager = { supports: (name: string) => boolean; loadFile: LoadFile };
type PluginManager = { addFileManager: (manager: FileManager) => void };
type Less = {
  FileManager: new () => FileManager;
  render: (
    source: string,
    options: Record<string, unknown>,
  ) => Promise<{ css: string; imports: string[] }>;
};

const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const asLess = (v: unknown): Less | undefined =>
  isRecord(v) && typeof v['render'] === 'function' && typeof v['FileManager'] === 'function'
    ? // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 使う 2 つがあることは見た（Less の公開 API）
      (v as unknown as Less)
    : undefined;

/** Finds imports the way soroe finds the others (packages, tsconfig aliases), then as Less does. */
function fileManager(less: Less): FileManager {
  const manager = new less.FileManager();
  const loadFile = manager.loadFile.bind(manager);
  manager.supports = (name) => !/^(?:https?:)?\/\//iu.test(name);
  manager.loadFile = async (name, dir, options, ...rest) => {
    // `@plugin` loads JavaScript through here too
    const found = options['mime'] === 'application/javascript' ? undefined : findLess(name, dir);
    return found === undefined
      ? loadFile(name, dir, options, ...rest)
      : { filename: found, contents: await Bun.file(found).text() };
  };
  return manager;
}

/** Less rejects with an object of its own, whose position is not in the message. */
function lessError(error: unknown, file: string): Error {
  if (!isRecord(error)) return new Error(`${file}: ${String(error)}`);
  const line = typeof error['line'] === 'number' ? `:${String(error['line'])}` : '';
  const message = stringOr(error['message'], 'cannot compile');
  return new Error(`${stringOr(error['filename'], file)}${line}: ${message}`, { cause: error });
}

export async function compileLess(
  { file, source }: StyleSource,
  root: string,
): Promise<CompiledCss> {
  const less = await projectCompiler(['less'], root, asLess);
  if (less === undefined) throw missingCompiler(file, 'Less', 'less');
  const { additionalData, plugins: own, paths, ...options } = styleSettings(root).less ?? {};
  try {
    const { css, imports } = await less.render(
      await withAdditionalData(source, file, additionalData),
      {
        ...options,
        filename: file,
        paths: [dirname(file), root, ...(stringArray(paths) ?? [])],
        // `url()`s of imported files are relative to their own file: make them so to `file`
        rewriteUrls: 'all',
        plugins: [
          ...listOf(own),
          {
            install: (_: unknown, plugins: PluginManager) => {
              plugins.addFileManager(fileManager(less));
            },
          },
        ],
      },
    );
    return { css, files: imports };
  } catch (error) {
    throw lessError(error, file);
  }
}
