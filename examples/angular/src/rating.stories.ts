import { assert, find, waitFor } from '@soroe/soroe';
import { argsToTemplate, type Meta, type StoryObj } from '@soroe/soroe/angular';
import { expect, fn } from '@soroe/soroe/test';

import { RatingComponent } from './rating.component';

/**
 * Without a `render`, the component is rendered with the args that are its inputs and outputs
 * bound: `<app-rating [label]="label" (rate)="rate($event)">`. New args reach the running
 * component, so a picked rating stays when you change the label.
 */
const meta: Meta<RatingComponent> = {
  tags: ['autodocs'],
  title: 'angular/Rating',
  component: RatingComponent,
  args: { label: 'Rating', max: 5, value: 3, size: 'medium', rate: fn() },
  argTypes: { max: { control: { type: 'range', min: 3, max: 10 } } },
  parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj<RatingComponent>;

export const Default: Story = {};
export const Large: Story = { args: { size: 'large', value: 4 } };
export const TenStars: Story = { args: { max: 10, value: 7 } };

/** A template of the story's own: `argsToTemplate` binds every arg that is set. */
export const WithTemplate: Story = {
  render: (args) => ({
    props: args,
    template: `<p>How was it?</p><app-rating ${argsToTemplate(args)}></app-rating>`,
  }),
};

export const ClickRates: Story = {
  play: async ({ canvasElement, args, step }) => {
    await step('click the 5th star', () => {
      find(canvasElement, 'button[aria-label="5 of 5"]').click();
    });
    await step('shows 5 / 5 and emits', async () => {
      await waitFor(() => {
        assert(find(canvasElement, 'output').textContent === '5 / 5', 'expected 5 / 5');
      });
      await expect(args.rate).toHaveBeenCalledWith(5);
    });
  },
};
