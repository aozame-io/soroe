import { useEffect, useMemo, useState } from 'react';

import { track } from '../lib/analytics';
import { fetchProfile, type Profile } from '../lib/api';
import { currentUserId } from '../lib/session';

export type ProfileCardProps = {
  /** BCP 47 locale for dates and labels (the catalog passes the toolbar's Locale). */
  locale?: string;
};

const LABELS: Record<
  string,
  { follow: string; joined: string; signedOut: string; loading: string }
> = {
  en: { follow: 'Follow', joined: 'Joined', signedOut: 'Please sign in.', loading: 'Loading…' },
  ja: {
    follow: 'フォロー',
    joined: '登録日',
    signedOut: 'ログインしてください。',
    loading: '読み込み中…',
  },
  ar: {
    follow: 'متابعة',
    joined: 'انضم في',
    signedOut: 'يرجى تسجيل الدخول.',
    loading: 'جارٍ التحميل…',
  },
};

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; profile: Profile };

/** Loads the signed-in user's profile from the API. */
export function ProfileCard({ locale = 'en' }: ProfileCardProps) {
  const t = LABELS[locale.split('-')[0] ?? 'en'] ?? LABELS['en'];
  // Read once per mount (the session does not change while the card is shown).
  const id = useMemo(() => currentUserId(), []);
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    if (id === undefined) return undefined;
    let alive = true;
    const load = async (): Promise<void> => {
      try {
        const profile = await fetchProfile(id);
        if (alive) setState({ status: 'ok', profile });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (alive) setState({ status: 'error', message });
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [id]);

  if (t === undefined) return null;
  if (id === undefined) return <p className="profile-card">{t.signedOut}</p>;
  if (state.status === 'loading')
    return (
      <p className="profile-card" aria-busy="true">
        {t.loading}
      </p>
    );
  if (state.status === 'error')
    return (
      <p className="profile-card" role="alert">
        {state.message}
      </p>
    );
  const { profile } = state;
  const joined = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(profile.joinedAt),
  );
  return (
    <article className="profile-card">
      <h3>{profile.name}</h3>
      <p>{profile.role}</p>
      <p>
        {t.joined}: <time dateTime={profile.joinedAt}>{joined}</time>
      </p>
      <button type="button" onClick={() => track('follow', { id: profile.id })}>
        {t.follow}
      </button>
    </article>
  );
}
