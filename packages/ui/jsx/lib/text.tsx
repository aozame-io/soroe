/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';

import { Icon } from '../icon';

import s from './text.module.css';

export type DisclosureProps = {
  title: ReactNode;
  /** Makes the title a heading, so that screen readers can go from one to the next. */
  level?: 2 | 3 | 4;
  /** Of those with the same name, the browser keeps one open. */
  name?: string;
  /** Whether it starts open. The browser opens and closes it. */
  open?: boolean;
  children: ReactNode;
};

/** Details that only some readers want, closed until asked for. Works without client JavaScript. */
export function Disclosure({ title, level, name, open = false, children }: DisclosureProps) {
  const Title = level === undefined ? 'span' : (`h${level}` as const);
  const ref = useRef<HTMLDetailsElement>(null);
  // With a heading in its summary, NVDA said nothing when it opened or closed. `aria-expanded` makes it
  // speak. Set here and not in the HTML: where no script runs, it would stay as it first was
  useEffect(() => {
    const details = ref.current;
    const summary = details?.firstElementChild;
    if (level === undefined || details === null || !summary) return undefined;
    const tell = (): void => summary.setAttribute('aria-expanded', String(details.open));
    tell();
    details.addEventListener('toggle', tell);
    return () => {
      details.removeEventListener('toggle', tell);
      summary.removeAttribute('aria-expanded');
    };
  }, [level]);
  return (
    <details ref={ref} className={s['disclosure']} name={name} open={open}>
      <summary>
        <Icon name={ChevronRightIcon} />
        <Title>{title}</Title>
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** `Disclosure`s of one kind, one below the other. Give them all the same `name` to keep one open. */
export function Accordion({ children }: { children: ReactNode }) {
  return <div className={s['accordion']}>{children}</div>;
}
