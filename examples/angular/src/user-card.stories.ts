import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@soroe/soroe/angular';
import { expect, fn, userEvent, within } from '@soroe/soroe/test';

import { GREETING } from './greeter.service';
import { Tone, UserCardComponent } from './user-card.component';
import { UserCardModule } from './user-card.module';

/**
 * The decorators of `@storybook/angular`: `moduleMetadata` adds the NgModule that declares the
 * component and its pipe, `applicationConfig` provides what the injected service needs, and
 * `componentWrapperDecorator` wraps the story's template.
 */
const meta: Meta<UserCardComponent> = {
  tags: ['autodocs'],
  title: 'angular/UserCard',
  component: UserCardComponent,
  decorators: [
    moduleMetadata({ imports: [UserCardModule] }),
    applicationConfig({ providers: [{ provide: GREETING, useValue: 'Hello' }] }),
    componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`),
  ],
  args: { name: 'Ada Lovelace', tone: Tone.Neutral, follow: fn() },
};
export default meta;

type Story = StoryObj<UserCardComponent>;

export const Default: Story = {};
export const Brand: Story = { args: { tone: Tone.Brand, name: 'Grace Hopper' } };

/** A story's own `applicationConfig` provider wins over the meta's. */
export const OtherGreeting: Story = {
  decorators: [applicationConfig({ providers: [{ provide: GREETING, useValue: 'Welcome back' }] })],
};

export const Follows: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Follow' }));
    await expect(args.follow).toHaveBeenCalledWith('Ada Lovelace');
  },
};
