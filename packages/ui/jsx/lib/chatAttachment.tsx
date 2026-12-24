/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, PaperclipIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { isShown } from './moreParts';
import { ProgressCircle, Spinner } from './progress';

import s from './chatInput.module.css';

export type ChatAttachmentProps = {
  /** The name of the file. */
  name: string;
  /** More about it: the size, or that it is still on its way. */
  detail?: ReactNode;
  /** A small picture of it. Without one, a paperclip shows. */
  src?: string;
  /** With it, a button takes the file away: before the message is sent. */
  onRemove?: () => void;
  /** A link to open or to save it: in a message that was sent. */
  href?: string;
  /** It is on its way to the server. */
  busy?: boolean;
  /** How much of it has arrived, from 0 to 1. Left out, a ring turns. */
  progress?: number;
  /** Why it did not arrive, for the user. It shows in place of the `detail`. */
  error?: ReactNode;
  /** With an `error`, a button that sends it again. */
  onRetry?: () => void;
};

/** A file that goes with a message: in the field before it is sent, and in the message after. */
export function ChatAttachment(props: ChatAttachmentProps) {
  const { name, detail, src, onRemove, href, busy = false, progress, error, onRetry } = props;
  const words = useWords();
  const hasError = isShown(error) && !busy;
  const below = hasError ? error : detail;
  const title =
    href === undefined ? (
      <span className={s['file-name']}>{name}</span>
    ) : (
      <a className={s['file-name']} href={href}>
        {name}
      </a>
    );
  return (
    <span className={cx(s['file'], hasError && s['is-failed'])}>
      {busy ? (
        <span className={s['file-icon']}>
          {progress === undefined ? (
            <Spinner label={words.uploading(name)} />
          ) : (
            <ProgressCircle label={words.uploading(name)} value={progress} max={1} />
          )}
        </span>
      ) : src === undefined ? (
        <span className={s['file-icon']}>
          <Icon name={PaperclipIcon} />
        </span>
      ) : (
        <img className={s['file-icon']} src={src} alt="" />
      )}
      <span className={s['file-text']}>
        {title}
        {isShown(below) ? <span className={s['file-detail']}>{below}</span> : null}
      </span>
      {hasError && onRetry !== undefined ? (
        <Button
          size="s"
          quiet
          aria-label={`${words.retry}, ${name}`}
          onClick={(e: { currentTarget: unknown }) => {
            // This button goes away: on to the one that stays
            const { currentTarget } = e;
            const next = currentTarget instanceof Element ? currentTarget.nextElementSibling : null;
            if (next instanceof HTMLElement) next.focus();
            onRetry();
          }}
        >
          {words.retry}
        </Button>
      ) : null}
      {onRemove === undefined ? null : (
        <IconButton
          icon={<CloseIcon />}
          label={(busy ? words.cancelUpload : words.remove)(name)}
          onClick={onRemove}
        />
      )}
      <VisuallyHidden status>
        {hasError ? `${name}: ` : null}
        {hasError ? error : null}
      </VisuallyHidden>
    </span>
  );
}
