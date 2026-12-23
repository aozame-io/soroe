'use client';
import { useActionState } from 'react';

import { save } from '@/actions/save';

export function SaveForm() {
  const [state, action, pending] = useActionState(async (_: string, form: FormData) => {
    await save(form);
    return `saved ${String(form.get('title'))}`;
  }, 'idle');
  return (
    <form action={action}>
      <input name="title" aria-label="title" defaultValue="first" />
      <button disabled={pending}>Save</button>
      <output>{state}</output>
    </form>
  );
}
