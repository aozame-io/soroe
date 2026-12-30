/**
 * `soroe init addon [name]`: scaffolds a local addon in `addons/<name>/`, like Storybook's
 * addon-kit: a toolbar toggle (global), a panel (parameter + events from the preview) and a
 * preview decorator, all written with the Storybook-shaped API.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { log } from '../../shared/log';

const NAME = /^[a-z][a-z0-9-]*$/u;

const CONSTANTS = `export const ADDON_ID = '__ID__';
export const TOOL_ID = \`\${ADDON_ID}/tool\`;
export const PANEL_ID = \`\${ADDON_ID}/panel\`;
/** \`parameters.__KEY__\`: a note shown in the panel (\`{ disable: true }\` hides the panel). */
export const PARAM_KEY = '__KEY__';
/** Global toggled by the toolbar button. */
export const GLOBAL_KEY = '__KEY__Outline';
export const EVENTS = { RESULT: \`\${ADDON_ID}/result\` };
`;

const MANAGER = `/** Manager half: runs in the catalog UI. \`render\` returns DOM, not React elements. */
import {
  addons,
  h,
  toolButton,
  types,
  useAddonState,
  useChannel,
  useGlobals,
  useParameter,
} from '@soroe/soroe/manager';

import { ADDON_ID, EVENTS, GLOBAL_KEY, PANEL_ID, PARAM_KEY, TOOL_ID } from './constants';

// Hooks follow React's rules: call them from functions whose names start with a capital letter.
function Tool(): HTMLElement {
  const [globals, updateGlobals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  return toolButton({
    icon: 'outline',
    label: 'Outline elements',
    onClick: () => updateGlobals({ [GLOBAL_KEY]: !active }),
    pressed: active,
  });
}

function Panel(): HTMLElement {
  const note = useParameter<string>(PARAM_KEY, 'No note for this story.');
  const [count, setCount] = useAddonState<number>(ADDON_ID, 0);
  useChannel({ [EVENTS.RESULT]: (n: number) => setCount(n) });
  return h(
    'div',
    { style: 'padding: 12px' },
    h('p', null, String(note)),
    h('p', null, \`Elements in the canvas: \${String(count)}\`),
  );
}

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'Outline elements',
    match: ({ viewMode }) => viewMode === 'story',
    render: () => Tool(),
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: '__TITLE__',
    paramKey: PARAM_KEY,
    render: () => Panel(),
  });
});
`;

const PREVIEW = `/** Preview half: runs in the canvas iframe, with the same exports as a preview file. */
import type { Decorator } from '@soroe/soroe';
import { addons, useEffect, useGlobals } from '@soroe/soroe/preview-api';

import { EVENTS, GLOBAL_KEY } from './constants';

const CLASS = '__ID__-outline';
const style = document.createElement('style');
style.textContent = \`.\${CLASS} * { outline: 1px solid rgb(0 120 212 / 60%); }\`;
document.head.append(style);

const channel = addons.getChannel();

// Capitalized, like a component, so that hooks may be called in it.
const WithOutline: Decorator = (Story, { canvasElement }) => {
  const [globals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  useEffect(() => {
    canvasElement.classList.toggle(CLASS, active);
    channel.emit(EVENTS.RESULT, canvasElement.querySelectorAll('*').length);
    return () => canvasElement.classList.remove(CLASS);
  }, [active, canvasElement]);
  return Story();
};

export const decorators = [WithOutline];
export const initialGlobals = { [GLOBAL_KEY]: false };
`;

const camel = (name: string): string =>
  name.replaceAll(/-([a-z0-9])/gu, (_, c: string) => c.toUpperCase());

const title = (name: string): string =>
  name
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

/** The files of a new addon, keyed by path relative to the project. */
export function addonFiles(name: string): Record<string, string> {
  if (!NAME.test(name)) {
    throw new Error(`Addon name "${name}" must be lowercase letters, digits and dashes.`);
  }
  const fill = (s: string): string =>
    s
      .replaceAll('__ID__', name)
      .replaceAll('__KEY__', camel(name))
      .replaceAll('__TITLE__', title(name));
  const dir = `addons/${name}`;
  return {
    [`${dir}/constants.ts`]: fill(CONSTANTS),
    [`${dir}/manager.ts`]: fill(MANAGER),
    [`${dir}/preview.ts`]: fill(PREVIEW),
  };
}

export async function initAddon(cwd: string, name = 'my-addon'): Promise<void> {
  await Promise.all(
    Object.entries(addonFiles(name)).map(async ([rel, content]) => {
      const file = Bun.file(join(cwd, rel));
      if (await file.exists()) {
        log.warn(`skip ${rel} (exists)`);
        return;
      }
      await mkdir(join(cwd, rel, '..'), { recursive: true });
      await Bun.write(file, content);
      log.info(`created ${rel}`);
    }),
  );
  log.info(`done. Add ${log.bold(`'./addons/${name}'`)} to \`addons\` in soroe.config.ts`);
}
