/** @jsxImportSource #jsx */
import { Button, Heading, Stack } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { ChooseOrganization } from './accounts';
import { nothing, ORGANIZATIONS, PROVIDERS } from './data';
import type { Mistakes } from './form';
import { SignIn } from './signIn';
import { CodeStep } from './twoSteps';

type Step = 'sign-in' | 'code' | 'team' | 'in';

/** A server that is made up: it answers after a moment, and knows one account. */
const later = (answer: () => void): void => {
  setTimeout(answer, 400);
};

/** What the form can tell without the server: only what is missing. */
function missing(values: Record<string, string>): Mistakes | undefined {
  const found: Record<string, string> = {};
  if ((values['email'] ?? '') === '') found['email'] = 'Type your email address.';
  if ((values['password'] ?? '') === '') found['password'] = 'Type your password.';
  return Object.keys(found).length === 0 ? undefined : found;
}

/** The screens joined, as an app does it: one state says which is shown. */
export function Flow() {
  const [step, setStep] = useState<Step>('sign-in');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [mistakes, setMistakes] = useState<Mistakes>();
  const ask = (isRight: boolean, next: Step, refusal: string): void => {
    setIsBusy(true);
    setError(undefined);
    later(() => {
      setIsBusy(false);
      if (isRight) setStep(next);
      else setError(refusal);
    });
  };
  if (step === 'sign-in')
    return (
      <SignIn
        busy={isBusy}
        error={error}
        mistakes={mistakes}
        providers={PROVIDERS}
        onProvider={nothing}
        onSubmit={(values) => {
          const found = missing(values);
          setMistakes(found);
          if (found !== undefined) return;
          ask(
            values['email'] === 'aoi@example.com' && values['password'] === 'correct horse',
            'code',
            'The email or the password is not right.',
          );
        }}
      />
    );
  if (step === 'code')
    return (
      <CodeStep
        from="app"
        busy={isBusy}
        error={error}
        onSubmit={(values) =>
          ask(values['code'] === '123456', 'team', 'That code is not right. Try the newest one.')
        }
      />
    );
  if (step === 'team')
    return <ChooseOrganization organizations={ORGANIZATIONS} onChoose={() => setStep('in')} />;
  return (
    <Stack>
      <Heading level={1}>You are in</Heading>
      <Stack row>
        <Button onClick={() => setStep('sign-in')}>Sign out</Button>
      </Stack>
    </Stack>
  );
}
