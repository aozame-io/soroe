import { useState } from 'preact/hooks';

import { formText, validateLogin } from '../../../shared/data';
import { Button } from './Button';
import { TextField } from './TextField';

export type LoginFormProps = {
  error?: string;
  submitting?: boolean;
  onSubmit?: (v: { email: string; password: string }) => void;
};

export function LoginForm({ error, submitting = false, onSubmit }: LoginFormProps) {
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!(e.currentTarget instanceof HTMLFormElement)) return;
    const data = new FormData(e.currentTarget);
    const email = formText(data, 'email');
    const password = formText(data, 'password');
    const next = validateLogin(email, password);
    setErrors(next);
    if (next.email === undefined && next.password === undefined) onSubmit?.({ email, password });
  };
  return (
    <form className="login" noValidate onSubmit={submit}>
      <h1 className="login__title">Sign in</h1>
      {error === undefined ? null : (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        placeholder="you@shop.dev"
        error={errors.email}
      />
      <TextField label="Password" name="password" type="password" error={errors.password} />
      <Button type="submit" label="Sign in" variant="primary" loading={submitting} />
    </form>
  );
}
