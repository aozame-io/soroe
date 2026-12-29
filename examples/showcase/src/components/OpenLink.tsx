import type { ReactNode } from 'react';

export type OpenLinkProps = {
  className: string;
  /** Marks the link of the page you are on */
  current?: boolean;
  onOpen: () => void;
  children: ReactNode;
};

/** A link to another page of the app. The page it stands on decides how to go there. */
export function OpenLink({ className, current = false, onOpen, children }: OpenLinkProps) {
  return (
    <a
      className={className}
      href="#root"
      aria-current={current ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault();
        onOpen();
      }}
    >
      {children}
    </a>
  );
}
