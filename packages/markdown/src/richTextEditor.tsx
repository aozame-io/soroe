/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState } from '#editing';
import { Tool, useLocale } from '#soroe-ui';

import { cx } from './cx';
import { EditorIcon } from './editorIcons';
import { richWordsOf, type RichTextEditorWords } from './editorWords';
import { isApple } from './field';
import { Markdown } from './markdown';
import type { Command } from './pm';
import { link, linkAt, pressed, unlink, type Pressed } from './richCommands';
import { RichLink } from './richLink';
import { addressOf, NONE, TOOLS, type RichTool } from './richTools';
import { richView, type Rich } from './richView';
import { onBarKey } from './toolbarKeys';

import look from './markdown.module.css';
import frame from './markdownEditor.module.css';
import s from './richTextEditor.module.css';

export type RichTextEditorProps = {
  /** The id of the field. A `FormField` gives it, and names the field: `(control) => <RichTextEditor {...control} />`. */
  id?: string;
  /** The name for screen readers, where no `FormField` names the field. */
  'aria-label'?: string | undefined;
  'aria-describedby'?: string | undefined;
  /** Marks a text that cannot be used, for the eye and for screen readers. */
  invalid?: boolean;
  required?: boolean;
  /** The name the text is sent under in a `<form>`. */
  name?: string;
  /** The Markdown, kept by the app. Left out, the editor keeps it, beginning with `defaultValue`. */
  value?: string;
  defaultValue?: string;
  /** Called with the whole text as Markdown at every change. */
  onChange?: (markdown: string) => void;
  /** How many lines high the field is at least. It grows with the text. */
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  /** The text can be read and selected, and not changed. */
  readOnly?: boolean;
  /** Other words for the buttons. Left out, they are English, Japanese or Chinese by the locale. */
  words?: Partial<RichTextEditorWords>;
};

/**
 * A field for writing a text as it will look: bold is bold, a list is a list. What it gives the
 * app is Markdown, the same as `MarkdownEditor`, so `Markdown` shows it and the two can be exchanged.
 * Markdown it does not write by itself (a table, HTML, a picture) stays in the text as it was written.
 */
export function RichTextEditor({
  id: given,
  invalid = false,
  required = false,
  name,
  value,
  defaultValue = '',
  onChange,
  rows = 8,
  placeholder = '',
  disabled = false,
  readOnly = false,
  words: ownWords,
  'aria-label': label,
  'aria-describedby': describedBy,
}: RichTextEditorProps) {
  const ownId = useId();
  const id = given ?? ownId;
  const words = richWordsOf(useLocale(undefined), ownWords);
  const hostRef = useRef<HTMLDivElement>(null);
  const beforeRef = useRef<HTMLDivElement>(null);
  const richRef = useRef<Rich | null>(null);
  const [own, setOwn] = useState(defaultValue);
  const [now, setNow] = useState<Pressed>(NONE);
  // The button that the Tab key reaches; the arrows go to the others
  const [entry, setEntry] = useState(0);
  // The address being typed for a link, while that row is open
  const [address, setAddress] = useState<string | undefined>(undefined);
  // Ends at once when the row is left, before the next drawing: the effect that gives the row the focus may still wait
  const isAskingRef = useRef(false);
  const [isWrong, setIsWrong] = useState(false);
  const [hasLink, setHasLink] = useState(false);
  // Until the editing surface is there, the text is drawn as the viewer draws it: a server's page has it
  const [isReady, setIsReady] = useState(false);
  // Known only in the browser: a server draws the names without the keys
  const [apple, setApple] = useState<boolean | undefined>(undefined);
  const text = value ?? own;
  const isFixed = disabled || readOnly;

  const openLink = (): void => {
    const rich = richRef.current;
    if (rich === null || rich.view.props.editable?.(rich.view.state) === false) return;
    const found = linkAt(rich.view.state);
    setHasLink(found !== undefined);
    setIsWrong(false);
    isAskingRef.current = true;
    setAddress(found?.href ?? '');
  };
  // What the editing surface reads at every use: the props and words of the last drawing
  const live = {
    isFixed,
    disabled,
    readOnly,
    placeholder,
    invalid,
    required,
    label,
    describedBy,
    rows,
    onChange,
    openLink,
  };
  const liveRef = useRef(live);
  liveRef.current = live;
  const doneRef = useRef(words.done);
  doneRef.current = words.done;

  useEffect(() => {
    setApple(isApple());
    const host = hostRef.current;
    if (host === null) return undefined;
    const rich = richView(host, {
      markdown: text,
      now: () => {
        const at = liveRef.current;
        const named = host.ownerDocument.querySelector(`#${CSS.escape(`${id}-label`)}`) !== null;
        return {
          isFixed: at.isFixed,
          placeholder: at.placeholder,
          done: doneRef.current,
          attributes: {
            id,
            role: 'textbox',
            'aria-multiline': 'true',
            class: cx(look['markdown'], s['content']) ?? '',
            style: `min-height: calc(${at.rows}lh + var(--soroe-space-s) * 2)`,
            ...(at.label === undefined
              ? named
                ? { 'aria-labelledby': `${id}-label` }
                : {}
              : { 'aria-label': at.label }),
            ...(at.describedBy === undefined || at.describedBy === ''
              ? {}
              : { 'aria-describedby': at.describedBy }),
            ...(at.invalid ? { 'aria-invalid': 'true' } : {}),
            ...(at.required ? { 'aria-required': 'true' } : {}),
            ...(at.disabled ? { 'aria-disabled': 'true' } : {}),
            // Not editable, and still reached by the Tab key, to be read
            ...(at.readOnly && !at.disabled ? { 'aria-readonly': 'true', tabindex: '0' } : {}),
          },
        };
      },
      onChange: (markdown) => {
        setOwn(markdown);
        liveRef.current.onChange?.(markdown);
      },
      onState: (state) => setNow(pressed(state)),
      onLink: () => liveRef.current.openLink(),
    });
    richRef.current = rich;
    // Gone at once for the eye and for screen readers; out of the page with the next drawing
    if (beforeRef.current !== null) beforeRef.current.hidden = true;
    setIsReady(true);
    setNow(pressed(rich.view.state));
    // A press on the label of a `FormField` goes to the field, as with any other control
    const named = host.ownerDocument.querySelector(`#${CSS.escape(`${id}-label`)}`);
    const focus = (): void => rich.view.focus();
    named?.addEventListener('click', focus);
    return () => {
      named?.removeEventListener('click', focus);
      richRef.current = null;
      rich.destroy();
      setIsReady(false);
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 編集の面は 1 回だけ作る。あとの変更は下の 2 つの effect が渡す
  }, [id]);
  useEffect(() => {
    if (value !== undefined) richRef.current?.load(value);
  }, [value]);
  useEffect(() => {
    richRef.current?.refresh();
  }, [
    isFixed,
    disabled,
    readOnly,
    placeholder,
    invalid,
    required,
    label,
    describedBy,
    rows,
    words.done,
  ]);
  useEffect(() => {
    if (address !== undefined && isAskingRef.current)
      hostRef.current?.ownerDocument
        .querySelector<HTMLElement>(`#${CSS.escape(`${id}-link`)}`)
        ?.focus();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 行が開いたときだけ。打つたびには動かさない
  }, [address === undefined]);

  const run = (command: Command): void => richRef.current?.run(command);
  const leaveLink = (): void => {
    isAskingRef.current = false;
    setAddress(undefined);
    richRef.current?.view.focus();
  };
  const applyLink = (): void => {
    const href = addressOf(address ?? '');
    if (href === undefined) {
      setIsWrong(true);
      return;
    }
    run(link(href));
    leaveLink();
  };
  const titleOf = (tool: RichTool): string =>
    tool.key === undefined || apple === undefined
      ? words[tool.name]
      : `${words[tool.name]} [${apple ? '⌘' : 'Ctrl'} ${tool.key.toUpperCase()}]`;
  const shortcut = (tool: RichTool): string | undefined =>
    tool.key === undefined || apple === undefined
      ? undefined
      : `${apple ? 'Meta' : 'Control'}+${tool.key.toUpperCase()}`;

  return (
    <div
      className={cx(frame['editor'], invalid && frame['is-invalid'], disabled && frame['is-off'])}
    >
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- the focus is on its buttons, one of which the Tab key reaches: the toolbar pattern of the ARIA practices */}
      <div
        role="toolbar"
        aria-label={words.formatting}
        aria-controls={id}
        className={frame['tools']}
        onKeyDown={onBarKey}
      >
        {TOOLS.map((tool, i) => [
          tool.first === true ? <span key={`${tool.name}-sep`} className={frame['sep']} /> : null,
          <Tool
            key={tool.name}
            title={titleOf(tool)}
            aria-label={words[tool.name]}
            aria-keyshortcuts={shortcut(tool)}
            aria-pressed={tool.on(now) ? 'true' : 'false'}
            aria-expanded={
              tool.run === undefined ? (address === undefined ? 'false' : 'true') : undefined
            }
            disabled={isFixed}
            tabIndex={i === entry ? 0 : -1}
            onFocus={() => setEntry(i)}
            onClick={() => (tool.run === undefined ? openLink() : run(tool.run))}
          >
            <EditorIcon name={tool.name} />
          </Tool>,
        ])}
      </div>
      {address === undefined ? null : (
        <RichLink
          id={`${id}-link`}
          words={words}
          address={address}
          isWrong={isWrong}
          hasLink={hasLink}
          onType={(typed) => {
            setAddress(typed);
            setIsWrong(false);
          }}
          onApply={applyLink}
          onRemove={() => {
            run(unlink);
            leaveLink();
          }}
          onClose={leaveLink}
        />
      )}
      <div ref={hostRef} />
      {isReady ? null : (
        <div
          ref={beforeRef}
          className={s['before']}
          style={{ minHeight: `calc(${rows}lh + var(--soroe-space-s) * 2)` }}
        >
          <Markdown text={text} />
        </div>
      )}
      {name === undefined ? null : <input type="hidden" name={name} value={text} />}
    </div>
  );
}
