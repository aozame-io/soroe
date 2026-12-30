/** The `css` part of a Vite config, and its plugins that work on stylesheets (Tailwind), for src/compile/styles. */
import { isAbsolute, resolve } from 'node:path';

import { isRecord, stringArray } from '../../shared/guards';
import { STYLESHEET, type StyleSource } from '../styles/languages';
import { setStyleAliases } from '../styles/resolve';
import { setSassOptions } from '../styles/sass';
import { setStyleSettings } from '../styles/settings';
import { containerOf } from './container';
import type { ViteProject } from './types';

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

/** Vite calls `additionalData` with the file's name, sass-loader with an object that has it. */
function sassOptions(css: Record<string, unknown>): Record<string, unknown> {
  const all = record(css['preprocessorOptions']);
  const {
    additionalData,
    api: _api,
    ...options
  } = { ...record(all['sass']), ...record(all['scss']) };
  if (typeof additionalData !== 'function') return { ...options, additionalData };
  return {
    ...options,
    additionalData: async (source: string, { resourcePath }: { resourcePath: string }) => {
      const result: unknown = await Reflect.apply(additionalData, undefined, [
        source,
        resourcePath,
      ]);
      return isRecord(result) ? result['content'] : result;
    },
  };
}

/** The id Vite gives a stylesheet, or a `<style>` of a component. */
const idOf = ({ file, lang }: StyleSource): string =>
  STYLESHEET.test(file) ? file : `${file}?type=style&lang.${lang}`;

export function applyStyles(project: ViteProject, root: string): void {
  const { css, aliases } = project;
  const options = record(css['preprocessorOptions']);
  const { postcss } = css;
  const container = containerOf(project);
  // Tailwind and others that work on CSS as it is written run before Vite's own CSS plugin
  const early = container.transformsEarly('/index.css', 'css');
  setSassOptions(root, sassOptions(css));
  setStyleAliases(
    root,
    Object.fromEntries(
      aliases.flatMap(({ find, replacement }) =>
        typeof find === 'string' && isAbsolute(replacement)
          ? [[find.replace(/\/$/u, ''), replacement]]
          : [],
      ),
    ),
  );
  setStyleSettings(root, {
    less: isRecord(options['less']) ? options['less'] : undefined,
    stylus: isRecord(options['stylus'])
      ? options['stylus']
      : isRecord(options['styl'])
        ? options['styl']
        : undefined,
    postcss:
      typeof postcss === 'string'
        ? resolve(project.root, postcss)
        : isRecord(postcss)
          ? postcss
          : undefined,
    localsConvention: stringArray([record(css['modules'])['localsConvention']])?.[0],
    transform: early
      ? async (style) => {
          const files: string[] = [];
          const { code } = await container.early(style.source, idOf(style), files);
          return {
            source: code,
            files,
            readsSources: files.some((file) => !STYLESHEET.test(file)),
          };
        }
      : undefined,
  });
}
