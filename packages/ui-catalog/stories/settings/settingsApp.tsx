/** @jsxImportSource #jsx */
import {
  ArrowLeftIcon,
  BellIcon,
  CreditCardIcon,
  EyeOffIcon,
  KeyIcon,
  LockIcon,
  PaletteIcon,
  ShieldIcon,
  UserIcon,
  UsersIcon,
} from '@soroe/icons';
import {
  AppLayout,
  Button,
  ConfirmDialog,
  Empty,
  ErrorBox,
  Heading,
  Link,
  Muted,
  NavList,
  SearchField,
  Skeleton,
  Stack,
  Toasts,
  UiProvider,
  VisuallyHidden,
  type NavItem,
} from '@soroe/ui/preact';

import { useEffect, useMemo, useRef, useState } from '#jsx';

import { translated } from '../language';
import { Account } from './account';
import { Appearance } from './appearance';
import { Billing } from './billing';
import { Keys } from './keys';
import { Members } from './members';
import { Notifications } from './notifications';
import { Privacy } from './privacy';
import { Profile } from './profile';
import { Security } from './security';
import {
  dialog,
  hrefOf,
  later,
  pageOf,
  PAGES,
  ShellContext,
  valueOf,
  type FieldEvent,
  type Page,
  type PageId,
  type Shell,
} from './shared';

export type SettingsProps = {
  // The page it opens on. `list` is the list of pages, which a phone starts with.
  page?: PageId | 'list';
  // The page is on its way, or did not come.
  state?: 'loading' | 'failed';
  // Every save fails.
  fails?: boolean;
  // Profile: something is changed, or is being saved.
  edited?: boolean;
  saving?: boolean;
  // Security: the step the dialog of two-step verification starts at.
  setup?: 'scan' | 'keep';
  // API keys: the new key is shown.
  shown?: boolean;
  // The id of a dialog that is open from the start.
  open?: string;
};

const ICONS = {
  profile: <UserIcon />,
  account: <LockIcon />,
  appearance: <PaletteIcon />,
  notifications: <BellIcon />,
  security: <ShieldIcon />,
  privacy: <EyeOffIcon />,
  members: <UsersIcon />,
  billing: <CreditCardIcon />,
  keys: <KeyIcon />,
} as const;

/** As narrow as where `AppLayout` puts its pages behind a button. */
const NARROW = '(width <= 760px)';

function useNarrow(): boolean {
  const [isNarrow, setIsNarrow] = useState(
    () => typeof matchMedia === 'function' && matchMedia(NARROW).matches,
  );
  useEffect(() => {
    const query = matchMedia(NARROW);
    const onChange = (): void => setIsNarrow(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return isNarrow;
}

/**
 * The pages that have the words in their title or among their settings. The catalog translates the
 * sample with `translated`: an app looks through the words of its own language.
 */
type Found = { page: Page; setting: string | undefined };

function found(words: string): Found[] {
  const asked = words.trim().toLowerCase();
  const has = (text: string): boolean => translated(text).toLowerCase().includes(asked);
  return PAGES.flatMap((page): Found[] => {
    if (asked === '' || has(page.title)) return [{ page, setting: undefined }];
    const setting = page.holds.find(has);
    return setting === undefined ? [] : [{ page, setting }];
  });
}

/** The search and the pages: at the side of a wide window, and the first page of a phone. */
function Pages({ current }: { current: PageId | undefined }) {
  const [words, setWords] = useState('');
  const items: NavItem[] = found(words).map(({ page, setting }) => ({
    href: hrefOf(page.id),
    icon: ICONS[page.id],
    current: page.id === current,
    title:
      setting === undefined ? (
        page.title
      ) : (
        <Stack gap="s">
          {page.title}
          <Muted>{setting}</Muted>
        </Stack>
      ),
  }));
  return (
    <Stack>
      <SearchField
        aria-label="Search the settings"
        placeholder="Search"
        value={words}
        onInput={(event: FieldEvent) => setWords(valueOf(event))}
      />
      {/* Always there, so that a screen reader reads how the search came out */}
      <VisuallyHidden status>
        {words.trim() !== '' && items.length === 0 ? 'No settings found' : null}
      </VisuallyHidden>
      {items.length === 0 ? (
        <Empty title="No settings found">Try another word.</Empty>
      ) : (
        <NavList label="Settings" items={items} />
      )}
    </Stack>
  );
}

function Waiting() {
  return (
    <Stack gap="xl" aria-busy="true">
      <VisuallyHidden status>Loading</VisuallyHidden>
      <Skeleton shape="box" width="12rem" height="2rem" />
      <Skeleton shape="box" width="100%" height="6rem" />
      <Skeleton lines={4} />
    </Stack>
  );
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <Stack>
      <Heading level={1}>Settings</Heading>
      <ErrorBox alert>
        The settings could not be loaded. Check the connection and try again.
      </ErrorBox>
      <Stack row>
        <Button onClick={onRetry}>Try again</Button>
      </Stack>
    </Stack>
  );
}

function Shown({ page, ...props }: SettingsProps & { page: PageId }) {
  if (page === 'profile') return <Profile edited={props.edited} saving={props.saving} />;
  if (page === 'account') return <Account />;
  if (page === 'appearance') return <Appearance />;
  if (page === 'notifications') return <Notifications />;
  if (page === 'security') return <Security setup={props.setup} />;
  if (page === 'privacy') return <Privacy />;
  if (page === 'members') return <Members />;
  if (page === 'billing') return <Billing />;
  return <Keys shown={props.shown} />;
}

/**
 * Settings of an account and its team. A wide window has the pages at the side; a phone starts with
 * their list and goes into one page at a time. Nothing is sent anywhere: `later` in ./shared.ts
 * stands where the requests of an app go.
 */
export function Settings({
  page: first = 'profile',
  state: firstState,
  open,
  ...props
}: SettingsProps) {
  const isNarrow = useNarrow();
  const [href, setHref] = useState(first === 'list' ? '/settings' : hrefOf(first));
  const [state, setState] = useState(firstState);
  const [textSize, setTextSize] = useState(14);
  const [isUnsaved, setIsUnsaved] = useState(false);
  const unsavedRef = useRef(false);
  const wantedRef = useRef('/settings');
  const shell = useMemo(
    (): Shell => ({
      fails: props.fails === true,
      setUnsaved: (unsaved) => {
        unsavedRef.current = unsaved;
        setIsUnsaved(unsaved);
      },
      textSize,
      setTextSize,
    }),
    [props.fails, textSize],
  );
  // Closing the tab or loading another site: only the browser can ask, in its own words
  useEffect(() => {
    if (!isUnsaved) return undefined;
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [isUnsaved]);
  useEffect(() => {
    if (open !== undefined) dialog(open)?.showModal();
  }, [open]);
  const navigate = (to: string): void => {
    if (to === href) return;
    if (!unsavedRef.current) {
      setHref(to);
      return;
    }
    wantedRef.current = to;
    dialog('leave-unsaved')?.showModal();
  };
  // A wide window has no list of its own: `/settings` is its first page
  const page = pageOf(href) ?? (isNarrow ? undefined : 'profile');
  const nav = useMemo(() => <Pages current={page} />, [page]);
  return (
    <UiProvider navigate={navigate} tokens={textSize === 14 ? undefined : { fontSize: textSize }}>
      <ShellContext.Provider value={shell}>
        <Toasts>
          <AppLayout title="Example App" nav={isNarrow ? undefined : nav} width="m">
            {page === undefined ? (
              <Stack gap="xl">
                <Heading level={1}>Settings</Heading>
                {nav}
              </Stack>
            ) : (
              <Stack gap="xl">
                {isNarrow ? (
                  <Link href="/settings">
                    <Stack row gap="s">
                      <ArrowLeftIcon />
                      Settings
                    </Stack>
                  </Link>
                ) : null}
                {state === 'loading' ? <Waiting /> : null}
                {state === 'failed' ? (
                  <Failed
                    onRetry={() => {
                      setState('loading');
                      later(() => setState(undefined));
                    }}
                  />
                ) : null}
                {state === undefined ? <Shown {...props} page={page} /> : null}
              </Stack>
            )}
          </AppLayout>
          <ConfirmDialog
            id="leave-unsaved"
            title="Leave without saving?"
            description="What you changed on this page is lost."
            confirmLabel="Leave"
            cancelLabel="Stay on the page"
            tone="danger"
            onConfirm={() => setHref(wantedRef.current)}
          />
        </Toasts>
      </ShellContext.Provider>
    </UiProvider>
  );
}
