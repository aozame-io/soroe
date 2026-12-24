/** What the pages of the settings share: the list of pages, and a draft that is saved later. */
import { useToast } from '@soroe/ui/preact';

import { createContext, useContext, useEffect, useState } from '#jsx';

export type PageId =
  | 'profile'
  | 'account'
  | 'appearance'
  | 'notifications'
  | 'security'
  | 'privacy'
  | 'members'
  | 'billing'
  | 'keys';

export type Page = {
  id: PageId;
  title: string;
  /** The settings on it, which the search also looks through. */
  holds: readonly string[];
};

export const PAGES: readonly Page[] = [
  { id: 'profile', title: 'Profile', holds: ['Picture', 'Name', 'About you'] },
  {
    id: 'account',
    title: 'Account',
    holds: ['Email address', 'Password', 'Delete the account'],
  },
  {
    id: 'appearance',
    title: 'Appearance',
    holds: ['Theme', 'Language', 'Text size'],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    holds: ['By email', 'On your devices', 'Summary by email'],
  },
  {
    id: 'security',
    title: 'Security',
    holds: ['Two-step verification', 'Passkeys', 'Devices signed in'],
  },
  {
    id: 'privacy',
    title: 'Privacy and data',
    holds: ['Who sees your profile', 'Usage data', 'Export your data'],
  },
  {
    id: 'members',
    title: 'Members',
    holds: ['Roles', 'Invitations'],
  },
  {
    id: 'billing',
    title: 'Plan and billing',
    holds: ['Choose a plan', 'Payment method', 'Invoices'],
  },
  {
    id: 'keys',
    title: 'Apps and API keys',
    holds: ['Connected apps', 'API keys'],
  },
];

/** The address of a page, and the page of an address. `/settings` is the list on a phone. */
export const hrefOf = (id: PageId): string => `/settings/${id}`;
export const pageOf = (href: string): PageId | undefined =>
  PAGES.find(({ id }) => hrefOf(id) === href)?.id;

export type Shell = {
  /** For the stories of the states: every save fails. */
  fails: boolean;
  /** A page says that it holds something that is not saved, so that leaving it asks first. */
  setUnsaved: (unsaved: boolean) => void;
  /** The size of the text in px, which the provider around the app gets as a token. */
  textSize: number;
  setTextSize: (px: number) => void;
};

export const ShellContext = createContext<Shell>({
  fails: false,
  setUnsaved: () => undefined,
  textSize: 14,
  setTextSize: () => undefined,
});

/** How long the server of the sample takes. A real app waits for its own. */
const WAIT = 900;

/** Runs `done` later, as an answer of a server would: nothing is sent anywhere. */
export const later = (done: () => void): void => {
  setTimeout(done, WAIT);
};

export type Draft<T> = {
  draft: T;
  set: (change: Partial<T>) => void;
  isUnsaved: boolean;
  isSaving: boolean;
  /** Why the last save did not work. */
  error: string | undefined;
  save: () => void;
  reset: () => void;
};

/**
 * Values that are edited together and saved with one button. Replace `later` with the request of
 * the app: on success keep the draft as saved, on failure keep the draft and say why.
 */
export function useDraft<T extends Record<string, unknown>>(
  first: T,
  // For the stories of the states: what is typed already, and a save that never ends
  { edited = first, saving = false }: { edited?: T; saving?: boolean } = {},
): Draft<T> {
  const { fails, setUnsaved } = useContext(ShellContext);
  const toast = useToast();
  const [saved, setSaved] = useState(first);
  const [draft, setDraft] = useState(edited);
  const [isSaving, setIsSaving] = useState(saving);
  const [error, setError] = useState<string>();
  const isUnsaved = JSON.stringify(draft) !== JSON.stringify(saved);
  useEffect(() => {
    setUnsaved(isUnsaved);
    return () => setUnsaved(false);
  }, [isUnsaved, setUnsaved]);
  return {
    draft,
    set: (change) => setDraft((now) => ({ ...now, ...change })),
    isUnsaved,
    isSaving,
    error,
    save: () => {
      if (saving) return;
      setIsSaving(true);
      setError(undefined);
      later(() => {
        setIsSaving(false);
        if (fails) {
          setError('Could not save. Check the connection and try again.');
          return;
        }
        setSaved(draft);
        toast('Saved.', { tone: 'success', seconds: 3 });
      });
    },
    reset: () => {
      setDraft(saved);
      setError(undefined);
    },
  };
}

/**
 * A setting that works at once. On failure it goes back to what it was, and a toast says so: the
 * switch must never show something the server does not have.
 */
export function useInstant<T>(first: T): [T, (next: T) => void] {
  const { fails } = useContext(ShellContext);
  const toast = useToast();
  const [value, setValue] = useState(first);
  return [
    value,
    (next) => {
      const before = value;
      setValue(next);
      if (fails)
        later(() => {
          setValue(before);
          toast('Could not save. The setting is back as it was.', { tone: 'danger' });
        });
    },
  ];
}

/** Opens and closes a `Dialog` by its id, for what happens after a request. */
export const dialog = (id: string): HTMLDialogElement | null =>
  document.querySelector<HTMLDialogElement>(`dialog#${id}`);

/** Puts the focus on the field that has to be corrected. */
export const focusOn = (id: string): void => {
  document.querySelector<HTMLElement>(`#${id}`)?.focus();
};

/** What a field holds, from its event. */
export const valueOf = (event: { target: EventTarget | null }): string => {
  const { target } = event;
  return target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
    ? target.value
    : '';
};

export type FieldEvent = { target: EventTarget | null };
export type SubmitEvent = { preventDefault: () => void };
