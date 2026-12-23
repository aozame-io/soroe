import { cookies, headers } from 'next/headers';

import { db } from '@/lib/db';

export async function UserBadge() {
  const name = (await cookies()).get('user')?.value ?? 'guest';
  const agent = (await headers()).get('x-agent') ?? 'none';
  return (
    <p data-testid="badge">
      {name} via {agent} ({db.saved.length})
    </p>
  );
}
