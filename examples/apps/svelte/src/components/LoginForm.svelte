<script lang="ts">
  import { validateLogin } from '../../../shared/data';
  import Button from './Button.svelte';
  import TextField from './TextField.svelte';

  type Props = {
    error?: string;
    submitting?: boolean;
    onSubmit?: (v: { email: string; password: string }) => void;
  };
  let { error, submitting = false, onSubmit }: Props = $props();
  let errors = $state<{ email?: string; password?: string }>({});
  function submit(e: SubmitEvent & { currentTarget: HTMLFormElement }) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get('email') ?? '');
    const password = String(data.get('password') ?? '');
    errors = validateLogin(email, password);
    if (!errors.email && !errors.password) onSubmit?.({ email, password });
  }
</script>

<form class="login" novalidate onsubmit={submit}>
  <h1 class="login__title">Sign in</h1>
  {#if error}<div class="alert" role="alert">{error}</div>{/if}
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
