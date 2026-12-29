import { Card, FormField, Stack, Steps, TextField } from '@najimu/ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';

type Draft = { name: string; email: string };
export type NewProjectProps = { onCreate?: (project: Draft) => void };

const STEPS = ['basics', 'invite', 'ready'] as const;

/** Three steps to a new project: name it, invite someone, done. */
export function NewProject({ onCreate }: NewProjectProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();

  const next = () => {
    if (step === 0 && name.trim() === '') {
      setError(t('needName'));
      return;
    }
    if (step === 1 && !email.includes('@')) {
      setError(t('needEmail'));
      return;
    }
    setError(undefined);
    if (step === 1) onCreate?.({ name, email });
    setStep(step + 1);
  };

  return (
    <Card role="region" className="wizard" aria-label={t('newProject')}>
      <Stack gap="xl">
        <Steps
          label={t('newProject')}
          items={STEPS.map((id) => ({ id, title: t(id) }))}
          current={STEPS[step] ?? 'ready'}
        />
        {step === 0 ? (
          <FormField key="name" label={t('projectName')} error={error}>
            {(control) => (
              <TextField
                {...control}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
              />
            )}
          </FormField>
        ) : null}
        {step === 1 ? (
          <FormField key="email" label={t('email')} error={error}>
            {(control) => (
              <TextField
                {...control}
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
              />
            )}
          </FormField>
        ) : null}
        {step === 2 ? (
          <h2>{t('thanks')}</h2>
        ) : (
          <Button
            label={step === 1 ? t('createProject') : t('continue')}
            variant="primary"
            onClick={next}
          />
        )}
      </Stack>
    </Card>
  );
}
