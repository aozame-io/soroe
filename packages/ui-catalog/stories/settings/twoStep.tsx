/** @jsxImportSource #jsx */
import {
  Button,
  Choice,
  CodeBlock,
  CodeField,
  CopyButton,
  Dialog,
  DialogActions,
  ErrorBox,
  FormField,
  Notice,
  QrCode,
  Stack,
  Steps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { focusOn, dialog, later, valueOf, type FieldEvent, type SubmitEvent } from './shared';

/** Made up. A real secret and real codes come from the server, once, and are never asked for again. */
const SECRET = 'JBSW Y3DP EHPK 3PXP';
/** What an authenticator app reads from the code. */
const ADDRESS = `otpauth://totp/Example:ada@example.com?secret=${SECRET.replaceAll(' ', '')}&issuer=Example`;
const BACKUP_CODES = [
  '3f7k-9m2q',
  'x8cd-41wz',
  'p0rn-6ysh',
  'b5ta-e9vu',
  'm2gj-7kq4',
  'w6zx-c1dn',
  'h9ye-0rsb',
  't4uv-8pmf',
].join('\n');

const STEPS = [
  { id: 'scan', title: 'Scan' },
  { id: 'check', title: 'Check the code' },
  { id: 'keep', title: 'Keep the backup codes' },
];

/**
 * What is shown once: said so before it is shown, easy to copy, and the dialog closes only after
 * the user says it is kept. Escape and the backdrop do not close this step.
 */
function BackupCodes({ onDone }: { onDone: () => void }) {
  const [isKept, setIsKept] = useState(false);
  const [error, setError] = useState('');
  return (
    <Stack>
      <Notice tone="warning" title="Keep these codes now">
        Each code signs you in once when you do not have your phone. They are not shown again.
      </Notice>
      <CodeBlock label="Backup codes">{BACKUP_CODES}</CodeBlock>
      <Stack row>
        <CopyButton text={BACKUP_CODES} label="Copy the codes" />
      </Stack>
      <Choice type="checkbox" checked={isKept} onChange={setIsKept}>
        I have kept the codes in a safe place
      </Choice>
      {error === '' ? null : <ErrorBox alert>{error}</ErrorBox>}
      <DialogActions>
        <Button
          tone="primary"
          onClick={() => {
            if (isKept) onDone();
            else setError('Keep the codes first, then tick the box.');
          }}
        >
          All done
        </Button>
      </DialogActions>
    </Stack>
  );
}

type Props = {
  /** For the story that shows the last step. */
  first?: 'scan' | 'keep' | undefined;
  onDone: () => void;
};

/** Turning on two-step verification: scan, prove that the app works, then keep the backup codes. */
export function TwoStepSetup({ first = 'scan', onDone }: Props) {
  const [step, setStep] = useState<'scan' | 'check' | 'keep'>(first);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const check = (event: SubmitEvent): void => {
    event.preventDefault();
    if (!/^\d{6}$/u.test(code)) {
      setError('Write the 6 digits your app shows.');
      focusOn('two-step-code');
      return;
    }
    setError('');
    setIsBusy(true);
    later(() => {
      setIsBusy(false);
      setStep('keep');
    });
  };
  return (
    <Dialog
      id="two-step"
      title="Turn on two-step verification"
      onCancel={(event: SubmitEvent) => {
        if (step === 'keep') event.preventDefault();
      }}
    >
      <Stack>
        <Steps label="Steps" items={STEPS} current={step} />
        {step === 'scan' ? (
          <Stack>
            <QrCode value={ADDRESS} label="Code for the authenticator app" width={180} />
            <CodeBlock label="Setup key">{SECRET}</CodeBlock>
            <Stack row>
              <CopyButton text={SECRET.replaceAll(' ', '')} label="Copy the key" />
            </Stack>
            <DialogActions>
              <Button closes="two-step">Cancel</Button>
              <Button tone="primary" onClick={() => setStep('check')}>
                Next
              </Button>
            </DialogActions>
          </Stack>
        ) : null}
        {step === 'check' ? (
          <form noValidate onSubmit={check}>
            <Stack>
              <FormField
                id="two-step-code"
                label="Code from your authenticator app"
                hint="6 digits."
                error={error}
              >
                {(control) => (
                  <CodeField
                    {...control}
                    length={6}
                    value={code}
                    onInput={(event: FieldEvent) => setCode(valueOf(event))}
                  />
                )}
              </FormField>
              <DialogActions>
                <Button onClick={() => setStep('scan')}>Back</Button>
                <Button type="submit" tone="primary" busy={isBusy}>
                  Check the code
                </Button>
              </DialogActions>
            </Stack>
          </form>
        ) : null}
        {step === 'keep' ? (
          <BackupCodes
            onDone={() => {
              dialog('two-step')?.close();
              setStep('scan');
              setCode('');
              onDone();
            }}
          />
        ) : null}
      </Stack>
    </Dialog>
  );
}
