/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon, CopyIcon } from '#icons';
import { useEffect, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';

import s from './data.module.css';

export type DataListProps = {
  items: readonly { name: string; value: ReactNode }[];
};

/** Names and their values: the facts about one thing. For several things of a kind use `Table`. */
export function DataList({ items }: DataListProps) {
  return (
    <dl className={s['list']}>
      {items.map(({ name, value }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type CopyButtonProps = {
  /** What is copied, or a function that makes it once the button is pressed. */
  text: string | (() => string);
  /** Else `Copy`. */
  label?: string;
  /** Shown, and said, once it is done: `Copied`. */
  copiedLabel?: string;
  /** When the browser does not allow it. */
  onError?: (error: unknown) => void;
};

/** Copies a text, and says that it did. */
export function CopyButton({ text, label, copiedLabel, onError }: CopyButtonProps) {
  const words = useWords();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(typeof text === 'string' ? text : text());
      setCopied(true);
    } catch (error) {
      onError?.(error);
    }
  };
  return (
    <span className={s['copy']}>
      <Button onClick={() => void copy()}>
        <Icon name={copied ? CheckIcon : CopyIcon} />
        {label ?? words.copy}
      </Button>
      {/* The name of the button stays: what changes in it is not read for sure */}
      <span role="status">{copied ? (copiedLabel ?? words.copied) : null}</span>
    </span>
  );
}

/** A name from code in a text. From the left in every language. */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className={s['code']} dir="ltr">
      {children}
    </code>
  );
}

export type CodeBlockProps = {
  /** What it is, for screen readers: a long one is scrolled with the keyboard. */
  label: string;
  children: string;
};

/** Several lines of code, as they are. */
export function CodeBlock({ label, children }: CodeBlockProps) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長いコードを、キーボードでスクロールできるように
    <pre className={s['block']} role="region" aria-label={label} tabIndex={0}>
      <code dir="ltr">{children}</code>
    </pre>
  );
}
