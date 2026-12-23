# Lit

With `renderer: 'lit'`, a story's `render` returns a Lit `html` template. Or set `component` to a
custom element's tag name: args become properties of the element, and callback args named
`onSomething` listen to the `something` event. Only the args that changed are written, so state the
element keeps for itself survives a control change.

As in Storybook, a template is drawn inside `<div id="root-inner">`. `render` may also return a string
of HTML or a DOM node; those go straight into the story's root, with no element around them. So does
the element of a story without `render`.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'lit' });
```

```json file=package.json
{
  "name": "lit-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "lit": "*", "@soroe/soroe": "*" }
}
```

```ts file=src/components/greeting-card.ts
import { css, html, LitElement } from 'lit';

export class GreetingCard extends LitElement {
  static override properties = { name: { type: String } };
  static override styles = css`
    p {
      padding: 12px;
      border: 1px solid #ccd;
      border-radius: 8px;
    }
  `;

  declare name: string;

  constructor() {
    super();
    this.name = 'World';
  }

  override render() {
    return html`<p>Hello, ${this.name}!</p>`;
  }
}

customElements.define('greeting-card', GreetingCard);
```

```ts file=src/components/GreetingCard.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import './greeting-card';

type Args = { name: string };

const meta: Meta<Args> = {
  title: 'Components/GreetingCard',
  component: 'greeting-card',
  args: { name: 'Ada' },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const Twice: Story = {
  render: ({ name }) => html`
    <greeting-card .name=${name}></greeting-card>
    <greeting-card .name=${`${name} again`}></greeting-card>
  `,
};
```

## Args

An arg sets the element's property of that name, or the attribute if the class only observes one
(`max-count`). As in Storybook 11, other parts of the element have arg names of their own:

| Arg             | Sets                                                     |
| --------------- | -------------------------------------------------------- |
| `--card-gap`    | A CSS custom property on the element                     |
| `header-slot`   | HTML for the `header` slot (`default-slot`: the unnamed) |
| `card-part`     | CSS declarations for `::part(card)`                      |
| `loading-state` | CSS declarations for `:state(loading)`                   |
| `close-event`   | A function listening to `close` (like `onClose`)         |
| `label-attr`    | The attribute `label`, where a property has the name too |

The [args table](../../writing-docs/autodocs.md#docgen) and the controls list these from the element's
source and its JSDoc:

```ts file=src/components/info-card.ts
import { html, LitElement } from 'lit';

/**
 * A card with a title.
 *
 * @slot - The text
 * @slot header - Replaces the title
 * @csspart card - The box
 * @cssprop {<length>} [--card-gap=8px] - Space inside
 */
export class InfoCard extends LitElement {
  static override properties = { heading: { type: String } };

  /** Shown above the text. */
  declare heading: string;

  constructor() {
    super();
    this.heading = '';
  }

  override render() {
    return html`<div part="card" style="padding: var(--card-gap, 8px)">
      <slot name="header"><strong>${this.heading}</strong></slot>
      <slot></slot>
    </div>`;
  }
}

customElements.define('info-card', InfoCard);
```

```ts file=src/components/InfoCard.stories.ts
import './info-card';

export default { title: 'Components/InfoCard', component: 'info-card', tags: ['autodocs'] };

export const Default = {
  args: {
    heading: 'Shipping',
    'default-slot': 'Arrives in <b>two days</b>.',
    '--card-gap': '16px',
    'card-part': 'border: 1px solid #ccd; border-radius: 8px',
  },
};
```

## Saving a component

Saving a Lit component reloads the canvas: a custom element cannot be defined twice, so it cannot be
swapped in place.
