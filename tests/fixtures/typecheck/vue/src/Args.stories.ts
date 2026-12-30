// What a story has to give, and what it may (what is an error here is one with Storybook 11's types)
import { definePreview, type Meta, type StoryObj } from '@soroe/soroe';
import { defineComponent, h, type FunctionalComponent, type PropType, type SlotsType } from 'vue';

import AppButton from './AppButton.vue';

const Field = defineComponent({
  props: {
    label: { type: String, required: true },
    size: { type: String as PropType<'small' | 'large'>, default: 'small' },
  },
  emits: { clear: (_by: string) => true },
  slots: Object as SlotsType<{ hint: { text: string } }>,
  setup: (props) => () => h('label', props.label),
});

const meta = { component: Field } satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Given: Story = {
  args: { label: 'Name', size: 'large', hint: 'Slot', onClear: (by) => by.trim() },
};
// @ts-expect-error -- no `label`
export const Forgotten: Story = {};
// @ts-expect-error -- `size` only accepts 'small' | 'large'
export const Wrong: Story = { args: { label: 'Name', size: 'huge' } };

const labelled = { component: Field, args: { label: 'Name' } } satisfies Meta<typeof Field>;
export const Labelled: StoryObj<typeof labelled> = {};

const Tag: FunctionalComponent<{ text: string }> = (props) => h('i', props.text);
const tag = { component: Tag } satisfies Meta<typeof Tag>;
export const TagStory: StoryObj<typeof tag> = { args: { text: 'x' } };
// @ts-expect-error -- no `text`
export const ForgottenTag: StoryObj<typeof tag> = {};

// `tsc` sees a `.vue` file as the plain component of env.d.ts: any args
const plain = { component: AppButton, args: { variant: 'primary' } } satisfies Meta<
  typeof AppButton
>;
export const Plain: StoryObj<typeof plain> = { args: { disabled: true } };

const factory = definePreview({}).meta({ component: Field });
export const Factory = factory.story({ args: { label: 'Name' } });
// @ts-expect-error -- no `label`
export const ForgottenFactory = factory.story();
