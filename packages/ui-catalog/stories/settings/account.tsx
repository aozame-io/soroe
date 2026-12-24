/** @jsxImportSource #jsx */
import {
  BusyArea,
  Button,
  Card,
  Dialog,
  DialogActions,
  FormField,
  Heading,
  Notice,
  PasswordField,
  PasswordStrength,
  SettingRow,
  Stack,
  TextField,
  useToast,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { strengthOf } from '../auth/strength';
import { focusOn, dialog, later, valueOf, type FieldEvent, type SubmitEvent } from './shared';

const EMAIL = 'aoi@example.com';

/** The address changes only once the new one is confirmed: until then the old one stays. */
function ChangeEmail({ onAsked }: { onAsked: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/u.test(email)) {
      setError('Write an address such as name@example.com.');
      focusOn('new-email');
      return;
    }
    setError('');
    setIsBusy(true);
    later(() => {
      setIsBusy(false);
      onAsked(email);
      setEmail('');
      dialog('change-email')?.close();
    });
  };
  return (
    <Dialog
      id="change-email"
      title="Change the email address"
      description="We send a link to the new address. The address changes when you open the link."
    >
      <form noValidate onSubmit={submit}>
        <BusyArea busy={isBusy}>
          <Stack>
            <FormField id="new-email" label="New email address" required="Required" error={error}>
              {(control) => (
                <TextField
                  {...control}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onInput={(event: FieldEvent) => setEmail(valueOf(event))}
                />
              )}
            </FormField>
            <FormField label="Password" hint="To be sure it is you.">
              {(control) => <PasswordField {...control} autoComplete="current-password" />}
            </FormField>
            <DialogActions>
              <Button closes="change-email">Cancel</Button>
              <Button type="submit" tone="primary" busy={isBusy}>
                Send the link
              </Button>
            </DialogActions>
          </Stack>
        </BusyArea>
      </form>
    </Dialog>
  );
}

/** A form of its own, with its own button: a password is never saved along with something else. */
function ChangePassword() {
  const toast = useToast();
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [errors, setErrors] = useState({ next: '', again: '' });
  const [isBusy, setIsBusy] = useState(false);
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const found = {
      next: next.length < 8 ? 'Use at least 8 characters.' : '',
      again: again === next ? '' : 'The two passwords are not the same.',
    };
    setErrors(found);
    if (found.next !== '') focusOn('new-password');
    else if (found.again !== '') focusOn('new-password-again');
    if (found.next !== '' || found.again !== '') return;
    setIsBusy(true);
    later(() => {
      setIsBusy(false);
      setNext('');
      setAgain('');
      toast('The password is changed. Other devices are signed out.', { tone: 'success' });
    });
  };
  return (
    <Card title="Password" level={2}>
      <form noValidate onSubmit={submit}>
        <BusyArea busy={isBusy}>
          <Stack>
            <FormField label="Current password">
              {(control) => <PasswordField {...control} autoComplete="current-password" />}
            </FormField>
            <FormField
              id="new-password"
              label="New password"
              hint={
                <>
                  At least 8 characters. A few words in a row are easy to keep and hard to guess.
                  <PasswordStrength {...strengthOf(next)} />
                </>
              }
              error={errors.next}
            >
              {(control) => (
                <PasswordField
                  {...control}
                  autoComplete="new-password"
                  value={next}
                  onInput={(event: FieldEvent) => setNext(valueOf(event))}
                />
              )}
            </FormField>
            <FormField id="new-password-again" label="New password, once more" error={errors.again}>
              {(control) => (
                <PasswordField
                  {...control}
                  autoComplete="new-password"
                  value={again}
                  onInput={(event: FieldEvent) => setAgain(valueOf(event))}
                />
              )}
            </FormField>
            <Stack row>
              <Button type="submit" busy={isBusy}>
                Change the password
              </Button>
            </Stack>
          </Stack>
        </BusyArea>
      </form>
    </Card>
  );
}

/**
 * What cannot be undone asks for more than a press: the address is typed, and the button says what
 * it does. The account goes after 14 days, and until then it can be taken back.
 */
function DeleteAccount() {
  const toast = useToast();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (typed.trim() !== EMAIL) {
      setError('This is not the address of the account.');
      focusOn('delete-typed');
      return;
    }
    setError('');
    setTyped('');
    dialog('delete-account')?.close();
    toast('The account will be deleted in 14 days. We sent you an email.', { tone: 'warning' });
  };
  return (
    <Dialog
      id="delete-account"
      title="Delete the account?"
      description="Your profile, your settings and your API keys are deleted after 14 days. Until then you can sign in to stop it. After that nothing can be brought back."
    >
      <form noValidate onSubmit={submit}>
        <Stack>
          <FormField
            id="delete-typed"
            label="To confirm, write the email address of the account"
            hint={EMAIL}
            error={error}
          >
            {(control) => (
              <TextField
                {...control}
                autoComplete="off"
                value={typed}
                onInput={(event: FieldEvent) => setTyped(valueOf(event))}
              />
            )}
          </FormField>
          <DialogActions>
            <Button closes="delete-account">Cancel</Button>
            <Button type="submit" tone="danger">
              Delete the account
            </Button>
          </DialogActions>
        </Stack>
      </form>
    </Dialog>
  );
}

export function Account() {
  const [asked, setAsked] = useState<string>();
  return (
    <Stack gap="xl">
      <Heading level={1}>Account</Heading>
      {asked === undefined ? null : (
        <Notice
          title="Confirm the new address"
          actions={<Button onClick={() => setAsked(undefined)}>Cancel the change</Button>}
        >
          We sent a link to the new address. It works for 24 hours. Until you open it, the address
          stays as it is.
        </Notice>
      )}
      <Card>
        <SettingRow title="Email address" description={EMAIL}>
          <Button opens="change-email">Change…</Button>
        </SettingRow>
      </Card>
      <ChangePassword />
      <Card title="Delete the account" level={2}>
        <SettingRow
          title="Delete this account"
          description="Everything of yours is deleted. This cannot be undone after 14 days."
        >
          <Button tone="danger" opens="delete-account">
            Delete the account…
          </Button>
        </SettingRow>
      </Card>
      <ChangeEmail onAsked={setAsked} />
      <DeleteAccount />
    </Stack>
  );
}
