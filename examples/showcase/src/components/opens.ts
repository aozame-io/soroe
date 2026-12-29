import type { MouseEvent } from 'react';

/** For a link to another page of the app. The page it stands on decides how to go there. */
export const opens = (onOpen: () => void) => ({
  href: '#root',
  onClick: (e: MouseEvent) => {
    e.preventDefault();
    onOpen();
  },
});
