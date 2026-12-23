/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Empty, ErrorBox, Kbd, Muted } from '@soroe/ui/preact';

/**
 * Components that say how things stand.
 *
 * - `Empty`: for a place with nothing in it. Do not stop at "nothing": say how to get something
 * - `ErrorBox`: what went wrong, with the whole message. If it appears after an action, add `alert`
 * - `Muted`: secondary text. Do not use `opacity` for that
 * - `Kbd`: a keyboard shortcut beside the action
 */
const meta: Meta = {
  title: 'Components/Feedback',
  subcomponents: { Empty, ErrorBox, Kbd, Muted },
};
export default meta;

export const Nothing: StoryObj = {
  render: () => (
    <Empty>
      This story has no args. Add <code>args</code> to get interactive controls.
    </Empty>
  ),
};
export const Shortcut: StoryObj = {
  render: () => (
    <span>
      Search <Kbd>Ctrl K</Kbd>
    </span>
  ),
};
export const Failure: StoryObj = {
  render: () => <ErrorBox alert>{'Error: expected "Clicks: 1"\nReceived: "Clicks: 0"'}</ErrorBox>,
};
export const Supporting: StoryObj = { render: () => <Muted>Stories are not affected.</Muted> };
