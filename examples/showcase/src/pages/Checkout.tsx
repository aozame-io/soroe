import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';

type Order = { email: string; address: string };
export type CheckoutProps = { onOrder?: (order: Order) => void };

const STEPS = ['contact', 'delivery', 'done'] as const;

/** Three steps from the cart to the order. */
export function Checkout({ onOrder }: CheckoutProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const next = () => {
    if (step === 0 && !email.includes('@')) {
      setError(t('needEmail'));
      return;
    }
    if (step === 1 && address.trim() === '') {
      setError(t('needAddress'));
      return;
    }
    setError('');
    if (step === 1) onOrder?.({ email, address });
    setStep(step + 1);
  };

  return (
    <section className="checkout" aria-label={t('checkout')}>
      <ol>
        {STEPS.map((name, i) => (
          <li key={name} aria-current={i === step ? 'step' : undefined}>
            {t(name)}
          </li>
        ))}
      </ol>
      {step === 0 ? (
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
      {step === 1 ? (
        <label className="field">
          {t('address')}
          <input
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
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
          label={step === 1 ? t('placeOrder') : t('continue')}
          variant="primary"
          onClick={next}
        />
      )}
    </section>
  );
}
