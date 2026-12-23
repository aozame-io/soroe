/** @jsxImportSource #jsx */
import { Sparkline, type SparklineProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Card, Grid, Stat } from '@soroe/ui/preact';

import { WEEKS } from './chartData';
import { inEnglish } from './language';

/**
 * The shape of a row of numbers, as small as a word: beside the number of now in a tile or a table.
 *
 * - It has no axis and no hover. Say in `label` what it shows, in words: that is all screen readers
 *   get
 * - It goes from its smallest value to its largest, so it shows the direction and not the size
 * - It comes from `@soroe/charts`, a package of its own beside `@soroe/ui`
 */
const meta: Meta<SparklineProps> = {
  title: 'Charts/Sparkline',
  component: Sparkline,
  args: {
    label: 'Orders in the last 12 weeks: up from 120 to 176',
    values: WEEKS,
  },
};
export default meta;

export const Default: StoryObj<SparklineProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', { name: 'Orders in the last 12 weeks: up from 120 to 176' }),
    ).toBeVisible();
  }),
};

/** With `area`, and in another of the chart colors. */
export const Area: StoryObj<SparklineProps> = { args: { area: true, color: 3 } };

/** Under the number of a `Stat`, each in a `Card`. */
export const InStats: StoryObj<SparklineProps> = {
  render: () => (
    <Grid>
      <Card>
        <Stat
          label="Orders this week"
          value="176"
          change="5 more than last week"
          trend="up"
          tone="success"
          hint={
            <Sparkline label="Orders in the last 12 weeks: up from 120 to 176" values={WEEKS} />
          }
        />
      </Card>
      <Card>
        <Stat
          label="Failed payments"
          value="18"
          change="5 more than last week"
          trend="up"
          tone="danger"
          hint={
            <Sparkline
              label="Failed payments in the last 12 weeks: between 9 and 18"
              values={[12, 11, 14, 9, 10, 13, 12, 11, 15, 13, 13, 18]}
              color={8}
              area
            />
          }
        />
      </Card>
    </Grid>
  ),
};
