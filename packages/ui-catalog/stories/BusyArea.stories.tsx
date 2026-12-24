/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  BusyArea,
  Button,
  FormField,
  Notice,
  Stack,
  Switch,
  TextField,
  type BusyAreaProps,
} from '@soroe/ui/preact';

import { useRef, useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Holds a form, or a part of the page, while what the user did is under way.
 *
 * - Nothing in it can be changed or pressed, so nothing is sent twice. What is typed stays, and the
 *   focus stays on the button that was pressed
 * - `label` is said to screen readers at once and shows after 0.3 seconds: what is over at once
 *   shows nothing
 * - When it is over, say the result with a toast or a `Notice`. After a failure everything works
 *   again, with what was typed
 * - `onCancel` adds a button that stops it. `page` holds the whole page: only for what must not be
 *   interrupted
 * - For content that is being fetched, use `loading` or `Loading`
 */
const meta: Meta<BusyAreaProps> = {
  title: 'Components/BusyArea',
  component: BusyArea,
  args: { busy: true, label: 'Saving' },
  argTypes: { children: { control: false } },
};
export default meta;

type FormProps = Partial<BusyAreaProps> & { fails?: boolean; time?: number };

function Profile({ fails = false, time = 1500, ...area }: FormProps) {
  const [state, setState] = useState<'ready' | 'saving' | 'saved' | 'failed'>('ready');
  const [name, setName] = useState('Aoki');
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const save = (): void => {
    setState('saving');
    timerRef.current = setTimeout(() => setState(fails ? 'failed' : 'saved'), time);
  };
  const cancel = (): void => {
    clearTimeout(timerRef.current);
    setState('ready');
  };
  const isBusy = area.busy ?? state === 'saving';
  return (
    <Stack gap="l">
      <BusyArea
        {...area}
        busy={isBusy}
        label={area.label ?? 'Saving'}
        {...(area.onCancel === undefined ? {} : { onCancel: cancel })}
      >
        <Stack gap="l">
          <FormField label="Name">
            {(control) => (
              <TextField
                {...control}
                value={name}
                onInput={(e: { target: EventTarget | null }) => {
                  if (e.target instanceof HTMLInputElement) setName(e.target.value);
                }}
              />
            )}
          </FormField>
          <Switch defaultChecked>Show my name to the team</Switch>
          <div>
            <Button tone="primary" busy={isBusy} onClick={save}>
              Save
            </Button>
          </div>
        </Stack>
      </BusyArea>
      {state === 'saved' ? <Notice tone="success">Saved.</Notice> : null}
      {state === 'failed' ? (
        <Notice tone="danger" alert>
          It could not be saved. Your changes are still here: try again.
        </Notice>
      ) : null}
    </Stack>
  );
}

export const Default: StoryObj<BusyAreaProps> = {
  render: ({ busy, label }) => <Profile busy={busy} {...(label === undefined ? {} : { label })} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await userEvent.type(field, '!');
    await userEvent.click(canvas.getByRole('switch'));
    await expect(field).toHaveValue('Aoki');
    await expect(canvas.getByRole('switch')).toBeChecked();
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving');
  }),
};

/**
 * The button holds the form when it is pressed, and lets it go when the answer is there. The focus
 * is still on the button, and after a failure the user goes on with what they typed.
 */
export const Failure: StoryObj<BusyAreaProps> = {
  render: () => <Profile fails time={300} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const save = canvas.getByRole('button', { name: 'Save' });
    await userEvent.click(save);
    await expect(save).toHaveFocus();
    await waitFor(() => expect(canvas.getByRole('alert')).toBeVisible());
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '!');
    await expect(canvas.getByRole('textbox', { name: 'Name' })).toHaveValue('Aoki!');
  }),
};

/** `onCancel` shows a button in the sign. It is the one thing in the area that still works. */
export const WithAction: StoryObj<BusyAreaProps> = {
  render: () => <Profile onCancel={() => undefined} time={60_000} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '!');
    await expect(canvas.getByRole('textbox', { name: 'Name' })).toHaveValue('Aoki!');
  }),
};

function Paying({ hasCancel = true, time = 3000 }: { hasCancel?: boolean; time?: number }) {
  const [isBusy, setIsBusy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stop = () => {
    clearTimeout(timerRef.current);
    setIsBusy(false);
  };
  return (
    <>
      <Button
        tone="primary"
        onClick={() => {
          setIsBusy(true);
          timerRef.current = setTimeout(() => setIsBusy(false), time);
        }}
      >
        Pay
      </Button>
      <BusyArea
        page
        busy={isBusy}
        label="Paying. Do not close this page."
        onCancel={hasCancel ? stop : undefined}
      />
    </>
  );
}

/**
 * `page` holds everything, as a dialog does, and gives the focus back when it is over. Escape
 * presses the button that cancels. Without `onCancel` there is no way out: keep that for seconds.
 */
export const WholeWindow: StoryObj<BusyAreaProps> = {
  render: () => <Paying />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pay = canvas.getByRole('button', { name: 'Pay' });
    await userEvent.click(pay);
    await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(pay).toHaveFocus());
  }),
};

/** Without `onCancel` nothing closes it: not Escape, however often, and not the back button of a phone. */
export const WholeWindowLocked: StoryObj<BusyAreaProps> = {
  render: () => <Paying hasCancel={false} time={8000} />,
};
