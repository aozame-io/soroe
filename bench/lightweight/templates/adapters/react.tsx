// Turns one CSF story (args, render, component) into the shape Ladle and StoryLite take.
// It applies the catalog's theme wrapper itself, since neither tool runs Storybook decorators.
import { createElement, type ReactNode } from 'react';

type Args = Record<string, unknown>;
type Render = (args: Args, ctx: { args: Args }) => ReactNode;
type StoryObj = {
  args?: Args;
  parameters?: { msw?: { handlers?: unknown[] } };
  argTypes?: Args;
  render?: Render;
};
type Meta = {
  component?: (props: Args) => ReactNode;
} & StoryObj;
type CsfModule = Record<string, unknown> & { default: Meta };

function resolve(
  mod: CsfModule,
  name: string,
): { args: Args; argTypes: Args; render: (a: Args) => ReactNode } {
  const meta = mod.default;
  const story = (mod[name] ?? {}) as StoryObj;
  const render: Render =
    story.render ??
    meta.render ??
    ((a) => (meta.component ? createElement(meta.component, a) : null));
  return {
    args: { ...meta.args, ...story.args },
    argTypes: { ...meta.argTypes, ...story.argTypes },
    render: (a) =>
      createElement(
        'div',
        { className: 'app-root', 'data-theme': 'light' },
        render(a, { args: a }),
      ),
  };
}

/** Ladle: a function component with `.args` / `.argTypes` (and `.msw`, its built-in mocking) on it. */
export function ladle(
  mod: CsfModule,
  name: string,
): ((a: Args) => ReactNode) & { args: Args; argTypes: Args; msw: unknown[] } {
  const s = resolve(mod, name);
  const story = (mod[name] ?? {}) as StoryObj;
  const msw = story.parameters?.msw?.handlers ?? mod.default.parameters?.msw?.handlers ?? [];
  // Ladle wants the control as an object: `control: 'select'` becomes `control: { type: 'select' }`.
  const argTypes = Object.fromEntries(
    Object.entries(s.argTypes).map(([k, v]) => {
      const t: object = typeof v === 'object' && v !== null ? v : {};
      const control: unknown = 'control' in t ? t.control : undefined;
      return [k, typeof control === 'string' ? { ...t, control: { type: control } } : t];
    }),
  );
  return Object.assign((a: Args) => s.render(a), { args: s.args, argTypes, msw });
}

/** StoryLite: a CSF-like object whose render returns the element. */
export function storylite(
  mod: CsfModule,
  name: string,
): { args: Args; argTypes: Args; render: (a: Args) => ReactNode } {
  return resolve(mod, name);
}
