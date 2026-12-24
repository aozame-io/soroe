/** @jsxImportSource #jsx */
import { FormField, PaymentCard, TextField } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './cards.module.css';

const digits = (text: string, most: number): string => text.replaceAll(/\D/gu, '').slice(0, most);

/** The card fills in as one types, and turns over for the code on its back. */
export function PayForm() {
  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [expires, setExpires] = useState('');
  const [code, setCode] = useState('');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const toFront = (): void => setSide('front');
  return (
    <div className={s['pay']}>
      <PaymentCard
        label="Your card"
        issuer="Northlight Bank"
        number={number}
        holder={holder}
        expires={expires}
        code={code}
        side={side}
        onSideChange={setSide}
        contactless
      />
      <form className={s['fields']} autoComplete="off">
        <FormField label="Card number">
          {(control) => (
            <TextField
              {...control}
              inputMode="numeric"
              value={number}
              onFocus={toFront}
              onInput={(e) =>
                setNumber(
                  digits(e.currentTarget.value, 16).replaceAll(/(?<=^(?:\d{4})+)(?=\d)/gu, ' '),
                )
              }
            />
          )}
        </FormField>
        <FormField label="Name on the card">
          {(control) => (
            <TextField
              {...control}
              value={holder}
              onFocus={toFront}
              onInput={(e) => setHolder(e.currentTarget.value)}
            />
          )}
        </FormField>
        <FormField label="Expires" hint="Month and year">
          {(control) => (
            <TextField
              {...control}
              inputMode="numeric"
              value={expires}
              onFocus={toFront}
              onInput={(e) =>
                setExpires(digits(e.currentTarget.value, 4).replace(/^(\d\d)(?=\d)/u, '$1/'))
              }
            />
          )}
        </FormField>
        <FormField label="Security code" hint="On the back of the card">
          {(control) => (
            <TextField
              {...control}
              inputMode="numeric"
              value={code}
              onFocus={() => setSide('back')}
              onInput={(e) => setCode(digits(e.currentTarget.value, 4))}
            />
          )}
        </FormField>
      </form>
    </div>
  );
}
