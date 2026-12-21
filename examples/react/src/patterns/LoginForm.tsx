import { useState } from 'react';

import { Button } from '../components/Button';
import { TextField } from '../components/TextField';

export type LoginFormProps = {
  title?: string;
  onSubmit?: (data: { email: string; password: string }) => void;
};

export function LoginForm({ title = 'Sign in', onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const error = submitted && !email.includes('@') ? 'Enter a valid email' : undefined;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (email.includes('@')) onSubmit?.({ email, password });
      }}
      style={{
        display: 'grid',
        gap: 16,
        padding: 24,
        borderRadius: 12,
        border: '1px solid var(--acme-border, #e3e6ea)',
        background: 'var(--acme-surface, #fff)',
      }}
    >
      <h2 style={{ margin: 0 }}>{title}</h2>
      <TextField label="Email" type="email" onChange={setEmail} error={error} />
      <TextField label="Password" type="password" onChange={setPassword} />
      <Button type="submit" label="Continue" />
    </form>
  );
}
