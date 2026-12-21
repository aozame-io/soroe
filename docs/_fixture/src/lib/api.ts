export type Profile = { id: string; name: string };

/** Talks to the real backend. Stories answer it with `parameters.msw` instead. */
export async function fetchUser(id: string): Promise<Profile> {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Request failed: ${String(res.status)}`);
  const data: unknown = await res.json();
  if (
    typeof data !== 'object' ||
    data === null ||
    !('name' in data) ||
    typeof data.name !== 'string'
  ) {
    throw new Error('Unexpected response');
  }
  return { id, name: data.name };
}
