# Angular

Angular components are compiled in the browser by Angular's own JIT compiler, after a Bun bundler
plugin has prepared their source. Add the plugin to the `bunfig.toml` at the root of your project;
the dev server and `soroe build` both read it there:

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular"]
```

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'angular', stories: ['src/**/*.stories.ts'] });
```

Soroe uses the Angular packages of your project: `@angular/core`, `@angular/common`,
`@angular/compiler` and `@angular/platform-browser`, version 20 or later. It is tested with
Angular 20, 21 and 22. The Angular CLI and its builders are not used, so nothing else has to be installed.

Standalone components and components declared in an NgModule both work, as do the signal APIs
(`input()`, `model()`, `output()`, `viewChild()` and the others), `templateUrl`, `styleUrl` and
`styleUrls` (with Sass, Less or Stylus when the [compiler is installed](../../configure/styling-and-css.md)),
services injected through the constructor or with `inject()`, pipes and directives.

```ts nocheck
// src/rating.component.ts
import { Component, input, model, output } from '@angular/core';

@Component({
  selector: 'app-rating',
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.css',
})
export class RatingComponent {
  /** The text before the stars. */
  label = input('Rating');
  /** The picked rating. Two-way: `[(value)]`. */
  value = model(3);
  /** Emits the new rating when a star is picked. */
  rate = output<number>();

  pick(star: number) {
    this.value.set(star);
    this.rate.emit(star);
  }
}
```

```html
<!-- src/rating.component.html -->
<span>{{ label() }}</span>
@for (star of [1, 2, 3, 4, 5]; track star) {
<button type="button" [attr.aria-pressed]="star <= value()" (click)="pick(star)">
  {{ star }} ★
</button>
}
```

```css
/* src/rating.component.css */
button[aria-pressed='false'] {
  opacity: 0.5;
}
```

## Stories

Stories are written as for `@storybook/angular`. Without a `render`, the component is rendered with
the args that are its inputs and outputs bound, here
`<app-rating [label]="label" [value]="value" (rate)="rate($event)">`. Args that are neither are set
on the component's instance.

```ts nocheck
// src/rating.stories.ts
import { argsToTemplate, type Meta, type StoryObj } from '@soroe/soroe/angular';
import { fn } from '@soroe/soroe/test';

import { RatingComponent } from './rating.component';

const meta: Meta<RatingComponent> = {
  title: 'Components/Rating',
  component: RatingComponent,
  tags: ['autodocs'],
  args: { label: 'Rating', value: 3, rate: fn() },
};
export default meta;

type Story = StoryObj<RatingComponent>;

export const Default: Story = {};

export const WithTemplate: Story = {
  render: (args) => ({
    props: args,
    template: `<p>How was it?</p><app-rating ${argsToTemplate(args)}></app-rating>`,
  }),
};
```

A `render` function returns an object:

| Key                 | What it is                                                                  |
| ------------------- | --------------------------------------------------------------------------- |
| `props`             | The values the template reads, and the functions its event bindings call    |
| `template`          | The story's own template. Left out, the template is made from the component |
| `moduleMetadata`    | `declarations`, `imports`, `providers` and `schemas` for the story          |
| `applicationConfig` | What `bootstrapApplication` gets, such as `providers` for the whole story   |
| `styles`            | CSS for the story's template                                                |

`argsToTemplate(args)` writes the bindings for a template of your own. It leaves out the args that
are `undefined`, so an input keeps its default. `{ include: [...] }` and `{ exclude: [...] }` pick
the args.

Changing a control sends the new args to the running component, so the state it keeps for itself
survives. A new template, new module metadata or a new application config starts the story anew.

## Decorators

`@soroe/soroe/angular` exports the three decorators of `@storybook/angular`:

```ts nocheck
// src/user-card.stories.ts
import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
} from '@soroe/soroe/angular';

import { UserCardComponent } from './user-card.component';
import { UserCardModule } from './user-card.module';

const meta: Meta<UserCardComponent> = {
  component: UserCardComponent,
  decorators: [
    // What the story's component needs around it
    moduleMetadata({ imports: [UserCardModule] }),
    // Providers for the application: the router, HTTP, a store
    applicationConfig({ providers: [provideRouter([])] }),
    // Wraps the story's template: a function of the template, or a component
    componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`),
  ],
};
export default meta;
```

A module that brings `BrowserModule` along (`BrowserAnimationsModule`, for one) may be imported by
an application only. In `moduleMetadata` its providers are given to the application instead, with a
warning that points to `applicationConfig`.

## Workspace settings

When the project has an `angular.json`, these build options are applied:

| Option                                  | In the catalog                                                 |
| --------------------------------------- | -------------------------------------------------------------- |
| `styles`                                | Loaded on the canvas, before the preview file                  |
| `polyfills` with `zone.js`              | zone.js is loaded, and change detection uses it                |
| `polyfills` (files)                     | Loaded on the canvas, before the styles                        |
| `assets` (folders)                      | Served as [static files](../../configure/images-and-assets.md) |
| `stylePreprocessorOptions.includePaths` | Sass looks for `@use` and `@import` there                      |

They come from the project that has a target of `@storybook/angular`, such as
`@storybook/angular:start-storybook`. Its options are read together with those of the build that its
`browserTarget` names, and win over them. A workspace without such a target is read from its first
application. Name another project with
`framework: { name: '@storybook/angular', options: { project: 'docs' } }`.

Without zone.js on the page, stories run with zoneless change detection. As in Storybook, a project
with a target of `@storybook/angular` gets zone.js in Angular 20 even when `polyfills` does not list
it, and `experimentalZoneless` turns that on or off.

zone.js cannot follow the `await` of the browser. As Angular's CLI does, Soroe rewrites the `async` functions of
your project in that case, with the TypeScript installed there. Those of packages stay as they are.

## Args table

The [args table](../../writing-docs/autodocs.md#docgen) and the controls are read from the
component's source: inputs, outputs, properties, methods and queries, in the sections Storybook
shows, with the types, defaults and JSDoc comments. Compodoc is not needed. A union of literals and
an `enum` get a radio or a select control.

A project that already runs Compodoc can hand its output over in the preview file, as with
Storybook. The rows are then made from it:

```ts nocheck
// .soroe/preview.ts
import { setCompodocJson } from '@soroe/soroe/angular';

import docJson from '../documentation.json';

setCompodocJson(docJson);
```

## Coming from `@storybook/angular`

With the [Storybook compatibility plugin](../../migration.md) in `bunfig.toml`, imports from
`@storybook/angular` and `@storybook/angular-vite` resolve to `@soroe/soroe/angular`, and
`framework: '@storybook/angular'` in the config selects the Angular renderer. Story files do not
have to change.

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular", "@soroe/soroe/storybook-compat"]
```

## Saving a component

Saving a component, its template or its styles reloads the canvas. Angular keeps the classes it has
compiled, so they cannot be swapped in place.

## Not supported yet

- Ahead-of-time (AOT) compilation. Stories run with the JIT compiler, so `@angular/compiler` is part
  of the built catalog, and templates are checked when a story is opened, not when the catalog is
  built.
- Sass or Less in the inline `styles` of a component (`inlineStyleLanguage`). Use `styleUrl`.
- `assets` entries with a `glob`. Only whole folders are served.
- An `extends` without the file's ending in `tsconfig.json` (`"extends": "../../tsconfig.base"`). Bun
  reads neither `paths` nor `experimentalDecorators` from it. Write `../../tsconfig.base.json`.
- Tailwind without a PostCSS config. The Angular CLI looks for `tailwind.config.js` by itself; here,
  add a [PostCSS config](../../configure/styling-and-css.md#postcss) with the plugin.
- Nx workspaces (`project.json`). Put the styles in the [preview file](../../configure/index.md) instead.
- Running Compodoc for you (`compodoc: true` of Storybook's builder). Soroe's own docgen is used, or
  the JSON you pass to `setCompodocJson`.
- The component's description from Compodoc's JSON. The class's JSDoc comment is used.
- [Portable stories](../../api/portable-stories.md) and the [Vitest plugin](../../writing-tests/integrations/vitest.md) for Angular.

These differ from Storybook on purpose:

- The args table marks an input as required only when it is (`input.required()`,
  `@Input({ required: true })`). With Compodoc, Storybook marks every member that is not optional.
- Private and protected members and lifecycle hooks (`ngOnInit` and the others) are left out of the
  args table.
