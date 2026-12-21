import { useState } from 'react';

export type LoginFormProps = {
  onSubmit?: (data: { email: string; password: string }) => void;
};

/** Email and password, with a check that the email looks valid. */
export function LoginForm({ onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!email.includes('@')) {
          setError('Enter a valid email');
          return;
        }
        setError('');
        onSubmit?.({ email, password });
      }}
      style={{ display: 'grid', gap: 12, width: 280 }}
    >
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
          }}
        />
      </label>
      {error === '' ? null : <p role="alert">{error}</p>}
      <button type="submit">Sign in</button>
    </form>
  );
}
