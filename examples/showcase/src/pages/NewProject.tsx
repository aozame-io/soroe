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
  const [error, setError] = useState('');

  const next = () => {
    if (step === 0 && name.trim() === '') {
      setError(t('needName'));
      return;
    }
    if (step === 1 && !email.includes('@')) {
      setError(t('needEmail'));
      return;
    }
    setError('');
    if (step === 1) onCreate?.({ name, email });
    setStep(step + 1);
  };

  return (
    <section className="wizard" aria-label={t('newProject')}>
      <ol>
        {STEPS.map((title, i) => (
          <li key={title} aria-current={i === step ? 'step' : undefined}>
            {t(title)}
          </li>
        ))}
      </ol>
      {step === 0 ? (
        <label className="field">
          {t('projectName')}
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
          />
        </label>
      ) : null}
      {step === 1 ? (
        <label className="field">
          {t('email')}
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
          />
        </label>
      ) : null}
      {error === '' ? null : (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {step === 2 ? (
        <h2>{t('thanks')}</h2>
      ) : (
        <Button
          label={step === 1 ? t('createProject') : t('continue')}
          variant="primary"
          onClick={next}
        />
      )}
    </section>
  );
}
