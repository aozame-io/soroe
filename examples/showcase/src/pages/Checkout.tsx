import { useState } from 'react';

import { Button } from '../components/Button';

type Order = { email: string; address: string };
export type CheckoutProps = { onOrder?: (order: Order) => void };

const STEPS = ['Contact', 'Delivery', 'Done'] as const;

/** Three steps from the cart to the order. */
export function Checkout({ onOrder }: CheckoutProps) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const next = () => {
    if (step === 0 && !email.includes('@')) {
      setError('Enter an email address');
      return;
    }
    if (step === 1 && address.trim() === '') {
      setError('Enter an address');
      return;
    }
    setError('');
    if (step === 1) onOrder?.({ email, address });
    setStep(step + 1);
  };

  return (
    <section className="checkout" aria-label="Checkout">
      <ol>
        {STEPS.map((name, i) => (
          <li key={name} aria-current={i === step ? 'step' : undefined}>
            {name}
          </li>
        ))}
      </ol>
      {step === 0 ? (
        <label className="field">
          Email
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
          Address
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
        <h2>Thank you! Your coffee is on its way.</h2>
      ) : (
        <Button label={step === 1 ? 'Place order' : 'Continue'} variant="primary" onClick={next} />
      )}
    </section>
  );
}
