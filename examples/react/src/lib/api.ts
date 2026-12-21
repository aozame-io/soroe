export type Profile = { id: string; name: string; role: string; joinedAt: string };

/** Talks to the real backend. In the catalog, `parameters.msw` answers it instead. */
export async function fetchProfile(id: string): Promise<Profile> {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Request failed: ${String(res.status)}`);
  const data: unknown = await res.json();
  if (!isProfile(data)) throw new Error('Unexpected response');
  return data;
}

function isProfile(v: unknown): v is Profile {
  return (
    typeof v === 'object' &&
    v !== null &&
    'id' in v &&
    'name' in v &&
    'role' in v &&
    'joinedAt' in v &&
    typeof v.name === 'string'
  );
}
