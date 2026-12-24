/** @jsxImportSource #jsx */
import {
  Button,
  Dialog,
  DialogActions,
  Guide,
  Notice,
  FormField,
  Select,
  Stack,
  TextField,
  type GuideProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { EXPENSE_GUIDE } from './guideSteps';

/** A small app for expenses, with ids that a guide can point at. */
export function Expenses({ guide }: { guide?: Partial<GuideProps> }) {
  const [isOpen, setIsOpen] = useState(guide?.open ?? false);
  const [step, setStep] = useState(guide?.step ?? 0);
  const [sent, setSent] = useState(0);
  return (
    <Stack gap="l">
      <Stack row gap="m">
        <Button id="new-expense" tone="primary" opens="expense">
          New expense
        </Button>
        <Button
          onClick={() => {
            setStep(0);
            setIsOpen(true);
          }}
        >
          Show me how
        </Button>
      </Stack>
      <div id="expenses">
        <Notice tone={sent > 0 ? 'success' : 'info'}>
          {sent > 0 ? 'Waiting for your manager.' : 'No expenses yet.'}
        </Notice>
      </div>
      <Dialog id="expense" title="New expense">
        <form
          method="dialog"
          onSubmit={() => {
            setSent(sent + 1);
          }}
        >
          <Stack gap="l">
            <FormField label="Amount" id="expense-amount">
              {(control) => <TextField {...control} name="amount" inputMode="numeric" />}
            </FormField>
            <FormField label="Kind" id="expense-kind">
              {(control) => (
                <Select {...control} name="kind">
                  <option value="">Choose one</option>
                  <option value="train">Train and bus</option>
                  <option value="food">Meals</option>
                </Select>
              )}
            </FormField>
          </Stack>
          <DialogActions>
            <Button closes="expense">Cancel</Button>
            <Button id="send-expense" type="submit" tone="primary">
              Send
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <Guide
        steps={EXPENSE_GUIDE}
        {...guide}
        open={isOpen}
        step={step}
        onStep={(to) => {
          setStep(to);
          guide?.onStep?.(to);
        }}
        onEnd={(how, at) => {
          setIsOpen(false);
          guide?.onEnd?.(how, at);
        }}
      />
    </Stack>
  );
}
