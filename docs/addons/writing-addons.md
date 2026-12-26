# Write an addon

This guide builds an addon with a toolbar button that outlines every element of the story, and a panel
that shows how many elements there are. It has the two halves every addon can have:

- the **manager** part runs in the catalog UI and adds the button and the panel;
- the **preview** part runs in the canvas, next to the story, and does the outlining.

The two talk through **globals** (the button's state) and **events** (the count).

Generate the same skeleton with:

```sh
bunx soroe init addon element-count
```

It writes `addons/element-count/` with three files much like the ones below, which pass lint (including the rules of
hooks) and type checks as they are.

## Constants

Both halves share ids, keys and event names:

```ts file=addons/element-count/constants.ts
export const ADDON_ID = 'element-count';
export const TOOL_ID = `${ADDON_ID}/tool`;
export const PANEL_ID = `${ADDON_ID}/panel`;
/** `parameters.elementCount`: a note shown in the panel. */
export const PARAM_KEY = 'elementCount';
/** Global toggled by the toolbar button. */
export const GLOBAL_KEY = 'elementCountOutline';
export const EVENTS = { RESULT: `${ADDON_ID}/result` };
```

## Manager

`render` functions return DOM. `h(tag, attributes, ...children)` builds it, and helpers such as
`toolButton` match the look of the built-in tools. Hooks follow React's rules: call them, in the same
order every time, from functions whose names start with a capital letter.

```ts file=addons/element-count/manager.ts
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
    title: 'Element count',
    paramKey: PARAM_KEY,
    render: () => Panel(),
  });
});
```

`render` runs again whenever the state it depends on changes (the selected story, args, globals...).
Returning the same element keeps it; returning a new one replaces the old. Elements that hold their
own state, such as a text field being typed into, should be created once outside `render` and
returned each time.

## Preview

The preview part exports the same things a preview file does. A decorator reacts to the global and
reports the count back:

```ts file=addons/element-count/preview.ts
import type { Decorator } from '@soroe/soroe';
import { addons, useEffect, useGlobals } from '@soroe/soroe/preview-api';

import { EVENTS, GLOBAL_KEY } from './constants';

const CLASS = 'element-count-outline';
const style = document.createElement('style');
style.textContent = `.${CLASS} * { outline: 1px solid rgb(0 120 212 / 60%); }`;
document.head.append(style);

const channel = addons.getChannel();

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
```

## Register and use it

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/element-count'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { elementCount: 'A button is a single element.' },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## Publishing it as a package

Expose the two halves with `exports`. TypeScript can be published as is; Soroe bundles it with
Bun.

```json
{
  "name": "acme-addon-element-count",
  "type": "module",
  "exports": { "./manager": "./src/manager.ts", "./preview": "./src/preview.ts" },
  "peerDependencies": { "@soroe/soroe": "*" }
}
```

Add a `./preset` export when the addon takes options ([Write a preset](./writing-presets.md)).

## Supporting Storybook too

The preview half can be shared with a Storybook version of the addon: decorators, parameters, globals,
the hooks and the event names are the same, so only the import path differs
(`storybook/preview-api` and `@soroe/soroe/preview-api`). On the manager side, registration, hooks and
the API are also the same; only rendering differs (React elements there, DOM here). Keep ids and keys in
a shared constants file, and write the two `render` layers separately.
