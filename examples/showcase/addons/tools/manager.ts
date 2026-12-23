/**
 * An addon of this project's own: keeps the toolbar short. Every story shows the viewport menu,
 * the sun / moon button and the vision simulator (the eye, which Storybook's accessibility addon
 * also shows on every story); a story asks for more with `parameters.tools`.
 */
import { DOCS_RENDERED, STORY_PREPARED } from '@soroe/soroe/core-events';
import { addons } from '@soroe/soroe/manager';

/** Names for `parameters.tools`, and the toolbar items they stand for */
const TOOLS = {
  backgrounds: ['storybook/background'],
  color: ['soroe/color-picker/tool'],
  density: ['global:density'],
  draw: ['soroe/draw/tool'],
  inspect: ['soroe/devtools/inspect'],
  link: ['copy', 'eject'],
  locale: ['soroe/i18n/tool'],
  measure: ['storybook/measure-addon/tool', 'storybook/outline'],
  notes: ['soroe/pin-notes/tool'],
  pseudo: ['storybook/pseudo-states/tool'],
  remount: ['remount', 'renderTime'],
  rendering: ['soroe/devtools/rendering'],
  themes: ['storybook/themes/tool'],
  zoom: ['zoom', 'fullscreen'],
} as const;

function show(names: unknown): void {
  const wanted: readonly unknown[] = Array.isArray(names) ? names : [];
  addons.setConfig({
    toolbar: Object.fromEntries(
      Object.entries(TOOLS).flatMap(([name, ids]) =>
        ids.map((id) => [id, { hidden: !wanted.includes(name) }]),
      ),
    ),
  });
}

show([]);

addons.register('showcase/tools', (api) => {
  api.on(STORY_PREPARED, ({ parameters }: { parameters: Record<string, unknown> }) => {
    show(parameters['tools']);
  });
  api.on(DOCS_RENDERED, () => {
    show([]);
  });
});
