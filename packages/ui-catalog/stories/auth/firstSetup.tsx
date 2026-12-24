/** @jsxImportSource #jsx */
import { Button, FormField, Select, Stack, Steps, TextField } from '@soroe/ui/preact';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';

const STEPS = [
  { id: 'profile', title: 'You' },
  { id: 'team', title: 'Your team' },
  { id: 'done', title: 'Ready' },
];

export type FirstSetupProps = {
  /** The step that is shown. */
  step: 'profile' | 'team';
  onSubmit: (values: Record<string, string>) => void;
  /** Goes on without an answer. What was left out can be set later, in the settings. */
  onSkip: () => void;
  busy?: boolean;
  mistakes?: Mistakes | undefined;
};

/**
 * The first questions after signing up, a few at a time. Ask only what the app needs to start:
 * every step can be skipped, and `Steps` says how many there are.
 */
export function FirstSetup({ step, onSubmit, onSkip, busy = false, mistakes }: FirstSetupProps) {
  return (
    <AuthFrame title="Set up your account">
      <Stack>
        <Steps label="Steps" items={STEPS} current={step} />
        <AuthForm onSubmit={onSubmit} busy={busy} mistakes={mistakes}>
          {step === 'profile' ? (
            <>
              <FormField label="What should we call you?" error={mistakes?.['nickname']}>
                {(control) => (
                  <TextField {...control} name="nickname" autoComplete="nickname" readOnly={busy} />
                )}
              </FormField>
              <FormField label="What do you do?">
                {(control) => (
                  <Select {...control} name="role">
                    <option>Design</option>
                    <option>Development</option>
                    <option>Sales</option>
                    <option>Something else</option>
                  </Select>
                )}
              </FormField>
            </>
          ) : (
            <FormField
              label="Name of your team"
              hint="You can change it later."
              error={mistakes?.['team']}
            >
              {(control) => (
                <TextField {...control} name="team" autoComplete="organization" readOnly={busy} />
              )}
            </FormField>
          )}
          <Stack row align="end">
            <Button quiet onClick={onSkip}>
              Skip for now
            </Button>
            <Button type="submit" tone="primary" busy={busy}>
              Continue
            </Button>
          </Stack>
        </AuthForm>
      </Stack>
    </AuthFrame>
  );
}
