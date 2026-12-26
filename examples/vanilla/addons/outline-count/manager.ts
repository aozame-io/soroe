/** Manager half: runs in the catalog UI. `render` returns DOM, not React elements. */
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
    h('p', null, `Elements in the canvas: ${String(count)}`),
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
    title: 'Outline Count',
    paramKey: PARAM_KEY,
    render: () => Panel(),
  });
});
