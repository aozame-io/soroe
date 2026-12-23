'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { db } from '@/lib/db';

export async function save(form: FormData): Promise<void> {
  db.saved.push(String(form.get('title')));
  revalidatePath('/posts');
  await Promise.resolve();
  if (form.get('title') === 'go') redirect('/posts');
}
