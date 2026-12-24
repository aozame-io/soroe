/** @jsxImportSource #jsx */
import {
  Badge,
  Button,
  Card,
  ChoiceCard,
  ConfirmDialog,
  DataTable,
  Fieldset,
  Heading,
  Link,
  Meter,
  SettingRow,
  Stack,
  useToast,
  type Column,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

type Plan = 'free' | 'team' | 'business';
type Invoice = { id: string; date: string; amount: string; paid: boolean };

const INVOICES: readonly Invoice[] = [
  { id: 'INV-0012', date: '2026-12-01', amount: '$48.00', paid: true },
  { id: 'INV-0011', date: '2026-11-01', amount: '$48.00', paid: true },
  { id: 'INV-0010', date: '2026-10-01', amount: '$36.00', paid: true },
];

const COLUMNS: Column<Invoice>[] = [
  { id: 'id', title: 'Invoice', nowrap: true, cell: ({ id }) => id },
  { id: 'date', title: 'Date', nowrap: true, cell: ({ date }) => date },
  {
    id: 'amount',
    title: 'Amount',
    nowrap: true,
    cell: ({ amount, paid }) => (
      <Stack row gap="s">
        {amount}
        {paid ? <Badge tone="success">Paid</Badge> : <Badge tone="warning">Not paid</Badge>}
      </Stack>
    ),
  },
  {
    id: 'file',
    title: 'File',
    end: true,
    cell: ({ id }) => (
      <Link href={`#${id}`} aria-label={`PDF of ${id}`}>
        PDF
      </Link>
    ),
  },
];

/**
 * The plan is chosen first and changed with a button that says what it costs: money never moves by
 * choosing alone. The card number is never shown, only its end, and it is typed on the page of the
 * payment service, not here.
 */
export function Billing() {
  const toast = useToast();
  const [plan, setPlan] = useState<Plan>('team');
  const [chosen, setChosen] = useState<Plan>('team');
  return (
    <Stack gap="xl">
      <Heading level={1}>Plan and billing</Heading>
      <Card>
        <Stack>
          <Fieldset legend="Choose a plan">
            <Stack>
              <ChoiceCard
                type="radio"
                name="plan"
                title="Free plan"
                checked={chosen === 'free'}
                onChange={() => setChosen('free')}
              >
                $0. Up to 3 members.
              </ChoiceCard>
              <ChoiceCard
                type="radio"
                name="plan"
                title="Team plan"
                checked={chosen === 'team'}
                onChange={() => setChosen('team')}
              >
                $12 for each member, every month. Up to 50 members.
              </ChoiceCard>
              <ChoiceCard
                type="radio"
                name="plan"
                title="Business plan"
                checked={chosen === 'business'}
                onChange={() => setChosen('business')}
              >
                $24 for each member, every month. Single sign-on and an audit log.
              </ChoiceCard>
            </Stack>
          </Fieldset>
          <Meter label="Members" value={4} max={50} text="4 of 50 members" />
          {chosen === plan ? null : (
            <Stack row>
              <Button tone="primary" opens="change-plan">
                Change the plan…
              </Button>
              <Button onClick={() => setChosen(plan)}>Keep the plan</Button>
            </Stack>
          )}
        </Stack>
      </Card>
      <Card>
        <SettingRow title="Payment method" description="Visa ending in 4242. Expires 08/2028.">
          <Button>Change on the payment page</Button>
        </SettingRow>
        <SettingRow title="Next invoice" description="$48.00 on January 1, 2027.">
          <Badge>Every month</Badge>
        </SettingRow>
      </Card>
      <DataTable label="Invoices" columns={COLUMNS} rows={INVOICES} sort={null} />
      <ConfirmDialog
        id="change-plan"
        title="Change the plan?"
        description="The new price applies from the next invoice. Until then you pay or get back the difference for the days that are left."
        confirmLabel="Change the plan"
        tone="primary"
        onConfirm={() => {
          setPlan(chosen);
          toast('The plan is changed.', { tone: 'success' });
        }}
      />
    </Stack>
  );
}
