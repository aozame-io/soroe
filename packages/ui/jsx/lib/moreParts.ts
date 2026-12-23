/** What the lists and tables that load part by part share. */
import type { ReactNode } from '#jsx';

/** What a list or a table takes to load its items part by part. */
export type MoreProps = {
  /**
   * There is more: called when the end comes into sight, or when the button is pressed. Add the
   * items that come to the ones that are there. Leave it out once there is no more.
   */
  onLoadMore?: (() => void) | undefined;
  /**
   * How more is asked for: by itself at the end (`scroll`), or with a button. Take `button` when
   * something follows that has to stay in reach, such as the footer of the page.
   */
  more?: 'scroll' | 'button' | undefined;
  /** Items are on their way: `true`, or the words to say it with. The ones that are there stay. */
  loading?: boolean | string | undefined;
  /** Why the items did not come, for the user. The ones that are there stay. */
  error?: ReactNode;
  /** With `error`: shows a button to try again. */
  onRetry?: (() => void) | undefined;
  /** Shown at the end once there is no more: `No more orders`. */
  noMore?: ReactNode;
};

export const isShown = (text: ReactNode): boolean =>
  text !== undefined && text !== null && text !== false && text !== '';

/** Whether a list is waiting for items: for `aria-busy` on what changes. */
export const isBusy = ({ loading }: MoreProps): boolean =>
  loading !== undefined && loading !== false;
