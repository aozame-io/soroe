# Addon types

Manager addons are UI elements registered with `addons.add(id, { type, … })` inside
`addons.register()`.

| Type                      | Appears                                            | Required fields          |
| ------------------------- | -------------------------------------------------- | ------------------------ |
| `types.PANEL`             | As a tab of the addon panel                        | `title`, `render`        |
| `types.TOOL`              | In the toolbar, on the left                        | `title`, `render`        |
| `types.TOOLEXTRA`         | In the toolbar, on the right                       | `title`, `render`        |
| `types.experimental_PAGE` | As a full page of the UI, opened at `?path=/<url>` | `url`, `title`, `render` |

Fields every type accepts:

- `match({ storyId, viewMode, path })`: show the element only when this returns true;
- `paramKey`: the element is hidden for stories whose `parameters[paramKey].disable` is true;
- `disabled`: a boolean, or a function of the story's parameters.

A panel's `title` can be a function returning DOM, to show a count or a badge.

```ts file=addons/inspector/manager.ts
import { addons, h, toolButton, types, useStorybookApi } from '@soroe/soroe/manager';

function CopyIdTool(): HTMLElement {
  const api = useStorybookApi();
  return toolButton({
    icon: 'copy',
    label: 'Copy the story id',
    onClick: () => {
      void navigator.clipboard.writeText(api.getCurrentStoryData()?.id ?? '');
    },
  });
}

addons.register('acme/inspector', () => {
  addons.add('acme/inspector/tool', {
    type: types.TOOLEXTRA,
    title: 'Copy the story id',
    render: () => CopyIdTool(),
  });
  addons.add('acme/inspector/page', {
    type: types.experimental_PAGE,
    url: '/inspector',
    title: 'Inspector',
    render: () => h('main', { style: 'padding: 24px' }, h('h1', null, 'Inspector')),
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/inspector'] });
```

**Not supported:** `types.TAB` (a tab next to the canvas per story); use `experimental_PAGE`.
