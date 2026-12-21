// Turns one CSF story (args, render, component) into a Vue component for a Histoire <Variant>.
// It applies the catalog's theme wrapper itself, since Histoire does not run Storybook decorators.
import { defineComponent, h, type Component } from 'vue';

type Args = Record<string, unknown>;
type StoryObj = {
  args?: Args;
  render?: (args: Args, ctx: { args: Args }) => Component;
};
type Meta = {
  component?: Component;
} & StoryObj;
type CsfModule = Record<string, unknown> & { default: Meta };

export function histoire(mod: CsfModule, name: string): Component {
  const meta = mod.default;
  const story = (mod[name] ?? {}) as StoryObj;
  const args = { ...meta.args, ...story.args };
  const render = story.render ?? meta.render;
  const inner: Component | undefined = render ? render(args, { args }) : meta.component;
  return defineComponent({
    name: `Story${name}`,
    setup: () => () =>
      h(
        'div',
        { class: 'app-root', 'data-theme': 'light' },
        inner ? [h(inner, render ? {} : args)] : [],
      ),
  });
}
