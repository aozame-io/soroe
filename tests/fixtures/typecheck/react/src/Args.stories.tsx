// What a story has to give, and what it may (what is an error here is one with Storybook 11's types)
import type { Meta, StoryObj } from '@soroe/soroe';
import { Component, forwardRef, memo, type ComponentProps } from 'react';

import { Button } from './Button';

// --- Nothing gives `label`, which Button requires
const bare = { component: Button } satisfies Meta<typeof Button>;
export default bare;
type Bare = StoryObj<typeof bare>;

export const Given: Bare = { args: { label: 'Save' } };
// @ts-expect-error -- no `args`
export const Forgotten: Bare = {};
// @ts-expect-error -- no `label`
export const ForgottenLabel: Bare = { args: { size: 'small' } };
// These two types do not say what the meta gives, so every arg is optional
export const OfComponent: StoryObj<typeof Button> = {};
const annotated: Meta<typeof Button> = { component: Button, args: { label: 'Save' } };
export const OfAnnotated: StoryObj<typeof annotated> = {};
export const Untyped: StoryObj = { args: { anything: 1 } };

// --- Args besides the component's props
type WithNote = ComponentProps<typeof Button> & { note: string; loud?: boolean };
const extra = {
  component: Button,
  args: { label: 'Save', note: 'x' },
  render: ({ note, loud, ...props }) => (
    <Button {...props} label={`${note} ${String(loud)} ${props.label}`} />
  ),
} satisfies Meta<WithNote>;
export const Note: StoryObj<typeof extra> = {
  args: { note: 'y', loud: true },
  play: ({ args }) => args.note.trim(),
};
// @ts-expect-error -- `note` is a string
export const WrongNote: StoryObj<typeof extra> = { args: { note: 1 } };

const late = { ...extra, args: { label: 'Save' } } satisfies Meta<WithNote>;
// @ts-expect-error -- the meta does not give `note`
export const ForgottenNote: StoryObj<typeof late> = {};

// Only a decorator reads the arg, or nothing with a type does
const framed = {
  component: Button,
  decorators: [(Story, { args }) => (args.loud === true ? <b>{Story()}</b> : Story())],
  args: { label: 'Save', note: 'x' },
} satisfies Meta<WithNote>;
export const Framed: StoryObj<typeof framed> = { args: { loud: true, note: 'z' } };
const plain = {
  component: Button,
  args: { label: 'Save', loud: true },
} satisfies Meta<ComponentProps<typeof Button> & { loud: boolean }>;
export const Quiet: StoryObj<typeof plain> = { args: { loud: false } };

// --- Every kind of component
type BoxProps = { text: string; depth?: number };
class Box extends Component<BoxProps> {
  override render() {
    return this.props.text;
  }
}
const Ref = forwardRef<HTMLDivElement, BoxProps>(({ text }, ref) => <div ref={ref}>{text}</div>);
const Memo = memo(({ text }: BoxProps) => <i>{text}</i>);
function List<T extends string>({ items, pick }: { items: T[]; pick: T }) {
  return <i>{items.indexOf(pick)}</i>;
}

const box = { component: Box, args: { text: 'x' } } satisfies Meta<typeof Box>;
export const BoxStory: StoryObj<typeof box> = { args: { depth: 1 } };
// @ts-expect-error -- `depth` is a number
export const WrongBox: StoryObj<typeof box> = { args: { depth: 'no' } };
const emptyBox = { component: Box } satisfies Meta<typeof Box>;
// @ts-expect-error -- no `text`
export const ForgottenBox: StoryObj<typeof emptyBox> = {};
const ref = { component: Ref } satisfies Meta<typeof Ref>;
export const RefStory: StoryObj<typeof ref> = { args: { text: 'x' } };
// @ts-expect-error -- no `text`
export const ForgottenRef: StoryObj<typeof ref> = {};
const memoed = { component: Memo } satisfies Meta<typeof Memo>;
export const MemoStory: StoryObj<typeof memoed> = { args: { text: 'x' } };
// @ts-expect-error -- no `text`
export const ForgottenMemo: StoryObj<typeof memoed> = {};
const list = { component: List, args: { items: ['a'] } } satisfies Meta<typeof List>;
export const ListStory: StoryObj<typeof list> = { args: { pick: 'a' } };
// @ts-expect-error -- no `pick`
export const ForgottenList: StoryObj<typeof list> = {};

// --- Props that depend on each other
type LinkProps = { kind: 'link'; href: string } | { kind: 'button'; onPress: () => void };
const Either = (props: LinkProps) => <i>{props.kind}</i>;
const either = { component: Either } satisfies Meta<typeof Either>;
export const AsLink: StoryObj<typeof either> = { args: { kind: 'link', href: '/' } };
// @ts-expect-error -- a link needs `href`
export const ForgottenHref: StoryObj<typeof either> = { args: { kind: 'link' } };
