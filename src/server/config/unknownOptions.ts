/**
 * Names in the config that Soroe does not know. A mistyped option would otherwise do nothing, and
 * say nothing: the type of `defineConfig` finds it only where a type check covers the config file.
 */
import { isRecord } from '../../shared/guards';
import { at, note } from '../../shared/model/notes';
import { closest } from '../../shared/options/closestName';
import { PLAIN_FIELDS } from '../../shared/options/configModels';
import type { Features } from '../../shared/options/define';
import { VISUAL_FIELDS } from '../visual/visualModel';

/** Options of Storybook's main.ts with nothing to do here (docs/api/main-config.md). */
const STORYBOOK_ONLY = new Set([
  'babel',
  'babelDefault',
  'config',
  'previewAnnotations',
  'previewMainTemplate',
  'swc',
  'webpack',
  'webpackFinal',
]);

const FEATURES: Required<Record<keyof Features, true>> = {
  actions: true,
  backgrounds: true,
  colorPicker: true,
  componentsManifest: true,
  controls: true,
  highlight: true,
  interactions: true,
  measure: true,
  outline: true,
  toolbars: true,
  viewport: true,
};

/**
 * Groups with names of their own. Storybook has more of them than Soroe (`features.experimentalRSC`),
 * so only a name close to one of these is told.
 */
const GROUPS: Readonly<Record<string, readonly string[]>> = {
  build: ['test'],
  core: ['allowedHosts', 'crossOriginIsolated'],
  docs: ['defaultName', 'docsMode'],
  features: Object.keys(FEATURES),
  share: ['image', 'pictures', 'url'],
  storySort: ['includeNames', 'locales', 'method', 'order'],
  visual: [...VISUAL_FIELDS, 'dir', 'reportDir'],
};

const OPTIONS = [...Object.keys(PLAIN_FIELDS), 'refs', 'visual'];

/** Notes the unknown names (src/shared/model/notes.ts), with the option that was most likely meant. */
export function noteUnknownOptions(config: unknown): void {
  if (!isRecord(config)) return;
  Object.keys(config)
    .filter((name) => !OPTIONS.includes(name) && !STORYBOOK_ONLY.has(name))
    .forEach((name) => {
      const near = closest(name, OPTIONS);
      const hint = near === undefined ? '' : `: did you mean \`${near}\`?`;
      at(name, () => {
        note(`is not an option${hint}`);
      });
    });
  Object.entries(GROUPS).forEach(([group, known]) => {
    const values = config[group];
    if (!isRecord(values)) return;
    Object.keys(values).forEach((name) => {
      const near = known.includes(name) ? undefined : closest(name, known);
      if (near === undefined) return;
      at(group, () => {
        at(name, () => {
          note(`is not an option: did you mean \`${near}\`?`);
        });
      });
    });
  });
}
