/**
 * Private composed catalogs in the sidebar, as in Storybook: a catalog that answers with a `loginUrl`
 * shows a "Sign in" button, which opens that page in a window of its own. When the window closes,
 * the catalog is loaded again (Storybook reloads the whole page).
 */
import { t } from '../i18n';
import { h, icon } from './dom';

import './refLogin.css';
import { refLogins } from './refs';
import { notify } from './ui';

const LOCK = {
  svg: '<rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
};
/** How often to look whether the login window was closed (another origin's window sends no event). */
const POLL_MS = 500;

function signIn(id: string, loginUrl: string, onClosed: () => void): void {
  const child = window.open(loginUrl, `soroe_auth_${id}`, 'resizable,scrollbars');
  if (child === null) {
    notify(t('The browser blocked the sign-in window. Allow pop-ups for this page.'), 4000);
    return;
  }
  const timer = setInterval(() => {
    if (!child.closed) return;
    clearInterval(timer);
    onClosed();
  }, POLL_MS);
}

/** One block for each catalog that needs a login. */
export function refLoginBlocks(onSignedIn: () => void): HTMLElement[] {
  return refLogins().map(({ ref, loginUrl }) =>
    h(
      'section',
      { class: 'soroe-ref-login', 'aria-label': ref.title },
      h('h3', null, ref.title),
      h('p', null, t('Sign in to browse this catalog.')),
      h(
        'button',
        { class: 'soroe-btn', onClick: () => signIn(ref.id, loginUrl, onSignedIn) },
        icon(LOCK, 16),
        t('Sign in'),
      ),
    ),
  );
}
