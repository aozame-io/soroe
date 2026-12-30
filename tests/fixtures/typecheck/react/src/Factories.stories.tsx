import { definePreview } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { Component } from 'react';

import { Button } from './Button';

const preview = definePreview({ parameters: { layout: 'centered' } });
const meta = preview.meta({ component: Button, args: { label: 'Button', onClick: fn() } });

export const Plain = meta.story();
export const Small = meta.story({ args: { size: 'small' } });
export const Smaller = Small.extend({ args: { label: 'S' } });
export const Clicked = meta.story({ play: ({ args }) => args.label.trim() });
// @ts-expect-error -- `size` only accepts 'small' | 'medium' | 'large'
export const Wrong = meta.story({ args: { size: 'huge' } });
// @ts-expect-error -- `label` is a string
preview.meta({ component: Button, args: { label: 1 } });
// @ts-expect-error -- Button has no `lable`
preview.meta({ component: Button, args: { lable: 'Button' } });

// --- Nothing gives `label`, which Button requires
const bare = preview.meta({ component: Button });
export const Given = bare.story({ args: { label: 'Save' } });
export const OwnRender = bare.story(() => <Button label="Save" />);
export const OwnRenderObject = bare.story({ render: () => <Button label="Save" /> });
export const RenderWithArgs = bare.story({
  args: { label: 'Save' },
  render: (args) => <Button {...args} label={args.label.trim()} />,
});
// @ts-expect-error -- no `label`
export const Forgotten = bare.story();
// @ts-expect-error -- no `label`
export const ForgottenArgs = bare.story({ args: { size: 'small' } });

// --- Args besides the component's props
const extra = preview.type<{ args: { note: string } }>().meta({ component: Button });
export const Note = extra.story({ args: { label: 'Save', note: 'x' } });
// @ts-expect-error -- no `note`
export const ForgottenNote = extra.story({ args: { label: 'Save' } });
export const StoryNote = meta.type<{ args: { note: string } }>().story({ args: { note: 'x' } });

class Box extends Component<{ text: string }> {
  override render() {
    return this.props.text;
  }
}
const box = preview.meta({ component: Box, args: { text: 'x' } });
export const BoxStory = box.story({ args: { text: 'y' } });
// @ts-expect-error -- no `text`
export const ForgottenBox = preview.meta({ component: Box }).story();

// Without a component, any args
const free = preview.meta({ title: 'Free', args: { a: 1 }, render: ({ a, b }) => `${a}${b}` });
export const Free = free.story({ args: { b: 2 } });
export const FreePlain = free.story();
