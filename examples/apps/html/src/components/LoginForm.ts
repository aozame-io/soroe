import { formText, validateLogin } from '../../../shared/data';
import { h } from '../dom';
import { Button } from './Button';
import { TextField } from './TextField';

export type LoginFormProps = {
  error?: string;
  submitting?: boolean;
  onSubmit?: (v: { email: string; password: string }) => void;
};

export function LoginForm({ error, submitting = false, onSubmit }: LoginFormProps) {
  const email = TextField({
    label: 'Email',
    name: 'email',
    type: 'email',
    placeholder: 'you@shop.dev',
  });
  const password = TextField({ label: 'Password', name: 'password', type: 'password' });
  const form = h(
    'form',
    { className: 'login', noValidate: true },
    h('h1', { className: 'login__title' }, 'Sign in'),
    error !== undefined && h('div', { className: 'alert', role: 'alert' }, error),
    email,
    password,
    Button({ type: 'submit', label: 'Sign in', variant: 'primary', loading: submitting }),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const values = {
      email: formText(data, 'email'),
      password: formText(data, 'password'),
    };
    const errors = validateLogin(values.email, values.password);
    email.setError(errors.email);
    password.setError(errors.password);
    if (errors.email === undefined && errors.password === undefined) onSubmit?.(values);
  });
  return form;
}
