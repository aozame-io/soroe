/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Card, Grid, Stat, type StatProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * One number that matters, with its name and how it changed.
 *
 * - Write `value` in the form of the reader's country (`Intl.NumberFormat`)
 * - The arrow of `trend` is not read: `change` says the direction in words
 * - Up is not always good. `tone` says whether the change is good or bad, and the color is never
 *   the only sign
 */
const meta: Meta<StatProps> = {
  title: 'Components/Stat',
  component: Stat,
  args: {
    label: 'Orders today',
    value: '1,204',
    change: '12% more than yesterday',
    trend: 'up',
    tone: 'success',
  },
  argTypes: {
    trend: { options: ['up', 'down', 'flat'], control: 'inline-radio' },
    tone: { options: ['neutral', 'success', 'danger'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<StatProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText('1,204')).toBeVisible();
    await expect(canvas.getByText('12% more than yesterday')).toBeVisible();
  }),
};
/** Several in a row, each in a `Card`. More errors is bad, although the arrow points up. */
export const Dashboard: StoryObj<StatProps> = {
  render: () => (
    <Grid>
      <Card>
        <Stat
          label="Orders today"
          value="1,204"
          change="12% more than yesterday"
          trend="up"
          tone="success"
        />
      </Card>
      <Card>
        <Stat
          label="Failed payments"
          value="18"
          change="5 more than yesterday"
          trend="up"
          tone="danger"
        />
      </Card>
      <Card>
        <Stat label="Average wait" value="42 s" change="The same as yesterday" trend="flat" />
      </Card>
      <Card>
        <Stat label="Open seats" value="7" hint="Counted at 9:00" />
      </Card>
    </Grid>
  ),
};
