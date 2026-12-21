# Lit

With `renderer: 'lit'`, a story's `render` returns a Lit `html` template. Or set `component` to a
custom element's tag name: args become properties of the element, and callback args named
`onSomething` listen to the `something` event. Only the args that changed are written, so state the
element keeps for itself survives a control change.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: 'lit' });
```

```json file=package.json
{
  "name": "lit-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "lit": "*", "web-catalog": "*" }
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
import { html } from 'lit';
import type { Meta, StoryObj } from 'web-catalog';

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

Saving a Lit component reloads the canvas: a custom element cannot be defined twice, so it cannot be
swapped in place.
