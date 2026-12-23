/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { typedText, useEffect, useId, useRef, useState } from '#editing';
import { Tool, useLocale } from '#soroe-ui';

import { cx } from './cx';
import type { DrawingName } from './drawings';
import { EditorIcon } from './editorIcons';
import { editorWordsOf, type MarkdownEditorWords } from './editorWords';
import { coded, continued, led, linked, marked, type Edit, type Typed } from './edits';
import { edit, isApple, isComposing, shortcutOf, typedOf, type FieldKeyEvent } from './field';
import { Markdown, type MarkdownProps } from './markdown';

import s from './markdownEditor.module.css';

type ToolName = Exclude<keyof MarkdownEditorWords, 'formatting' | 'preview'>;
type EditTool = { name: ToolName; run: (typed: Typed) => Edit; key?: string; first?: boolean };

/** In the order of the row. `first` begins a group; `key` is pressed with Ctrl, or ⌘ on a Mac. */
const TOOLS: readonly EditTool[] = [
  { name: 'bold', key: 'b', run: (typed) => marked(typed, '**') },
  { name: 'italic', key: 'i', run: (typed) => marked(typed, '*') },
  { name: 'strikethrough', run: (typed) => marked(typed, '~~') },
  { name: 'heading', first: true, run: (typed) => led(typed, 'heading') },
  { name: 'quote', run: (typed) => led(typed, 'quote') },
  { name: 'code', key: 'e', run: coded },
  { name: 'link', key: 'k', run: linked },
  { name: 'bulletedList', first: true, run: (typed) => led(typed, 'bullet') },
  { name: 'numberedList', run: (typed) => led(typed, 'ordered') },
  { name: 'taskList', run: (typed) => led(typed, 'task') },
];

const MOVES: Partial<Record<string, 'next' | 'previous' | 'first' | 'last'>> = {
  ArrowRight: 'next',
  ArrowLeft: 'previous',
  Home: 'first',
  End: 'last',
};

/** In the row of buttons: the arrows, Home and End go to another button. Tab leaves the row. */
function onBarKey(e: FieldKeyEvent): void {
  const move = e.altKey || e.ctrlKey || e.metaKey ? undefined : MOVES[e.key];
  if (move === undefined || !(e.currentTarget instanceof HTMLElement)) return;
  const row = e.currentTarget;
  const buttons = [...row.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const active = row.ownerDocument.activeElement;
  const at = active instanceof HTMLElement ? buttons.indexOf(active) : -1;
  const isBack = (move === 'previous') !== (getComputedStyle(row).direction === 'rtl');
  const step = move === 'next' || move === 'previous' ? (isBack ? -1 : 1) : 0;
  const next =
    step === 0
      ? buttons.at(move === 'first' ? 0 : -1)
      : buttons.at((at + step + buttons.length) % buttons.length);
  if (next === undefined) return;
  e.preventDefault();
  next.focus();
}

export type MarkdownEditorProps = {
  /** The id of the text field, for a `<label>`. A `FormField` gives it: `(control) => <MarkdownEditor {...control} />`. */
  id?: string;
  /** The name for screen readers, where no `<label>` or `FormField` names the field. */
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
  /** Called with the whole text at every change: typing, a button, a shortcut. */
  onChange?: (text: string) => void;
  /** How many lines high the field is at first. The user can drag it higher. */
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  /** The text can be read, selected and previewed, and not changed. */
  readOnly?: boolean;
  /** `false` leaves out the button that shows the text as it will be read. */
  preview?: boolean;
  /** How the preview reads the text: the props of `Markdown`, the same as where the text is shown later. */
  viewer?: Omit<MarkdownProps, 'text'>;
  /** Other words for the buttons. Left out, they are English, Japanese or Chinese by the locale. */
  words?: Partial<MarkdownEditorWords>;
};

/**
 * A field for writing Markdown: a plain text field, so every input method works as in any other,
 * with buttons and shortcuts for the signs, lists that go on at Enter, and a preview drawn by `Markdown`.
 */
export function MarkdownEditor({
  id: given,
  invalid = false,
  required = false,
  name,
  value,
  defaultValue = '',
  onChange,
  rows = 8,
  placeholder,
  disabled = false,
  readOnly = false,
  preview = true,
  viewer,
  words: ownWords,
  ...aria
}: MarkdownEditorProps) {
  const ownId = useId();
  const id = given ?? ownId;
  const words = editorWordsOf(useLocale(undefined), ownWords);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [isShown, setIsShown] = useState(false);
  // The button that the Tab key reaches; the arrows go to the others
  const [entry, setEntry] = useState(0);
  // Known only in the browser: a server draws the names without the keys
  const [apple, setApple] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    setApple(isApple());
  }, []);
  const text = value ?? own;
  const isFixed = disabled || readOnly;
  const previewAt = TOOLS.length;

  const run = (tool: EditTool): void => {
    const field = fieldRef.current;
    if (field !== null) edit(field, tool.run(typedOf(field)));
  };
  const onInput = (): void => {
    const now = fieldRef.current?.value ?? '';
    setOwn(now);
    onChange?.(now);
  };
  const onFieldKey = (e: FieldKeyEvent): void => {
    const field = fieldRef.current;
    if (field === null || isFixed || isComposing(e)) return;
    if (e.key === 'Enter' && !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) {
      const change = continued(typedOf(field));
      if (change === undefined) return;
      e.preventDefault();
      edit(field, change);
      return;
    }
    const key = shortcutOf(e);
    const tool = key === undefined ? undefined : TOOLS.find((one) => one.key === key);
    if (tool === undefined) return;
    e.preventDefault();
    run(tool);
  };
  const titleOf = (tool: EditTool): string =>
    tool.key === undefined || apple === undefined
      ? words[tool.name]
      : `${words[tool.name]} [${apple ? '⌘' : 'Ctrl'} ${tool.key.toUpperCase()}]`;
  const shortcut = (tool: EditTool): string | undefined =>
    tool.key === undefined || apple === undefined
      ? undefined
      : `${apple ? 'Meta' : 'Control'}+${tool.key.toUpperCase()}`;
  // Tab gets into the row at the button that was used last, or at the view while it hides the others
  const reached = isShown || isFixed ? previewAt : entry;

  return (
    <div className={cx(s['editor'], invalid && s['is-invalid'], disabled && s['is-off'])}>
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- the focus is on its buttons, one of which the Tab key reaches: the toolbar pattern of the ARIA practices */}
      <div
        role="toolbar"
        aria-label={words.formatting}
        aria-controls={id}
        className={s['tools']}
        onKeyDown={onBarKey}
      >
        {TOOLS.map((tool, i) => [
          tool.first === true ? <span key={`${tool.name}-sep`} className={s['sep']} /> : null,
          <Tool
            key={tool.name}
            title={titleOf(tool)}
            aria-label={words[tool.name]}
            aria-keyshortcuts={shortcut(tool)}
            disabled={isFixed || isShown}
            tabIndex={i === reached ? 0 : -1}
            onFocus={() => setEntry(i)}
            onClick={() => run(tool)}
          >
            <EditorIcon name={tool.name satisfies DrawingName} />
          </Tool>,
        ])}
        {preview ? (
          <Tool
            title={words.preview}
            aria-label={words.preview}
            aria-pressed={isShown ? 'true' : 'false'}
            disabled={disabled}
            className={s['last']}
            tabIndex={reached === previewAt ? 0 : -1}
            onFocus={() => setEntry(previewAt)}
            onClick={() => setIsShown(!isShown)}
          >
            <EditorIcon name="preview" />
          </Tool>
        ) : null}
      </div>
      <textarea
        ref={fieldRef}
        {...aria}
        id={id}
        name={name}
        className={s['text']}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        // Left out when it is off: hono/jsx would write `readOnly="false"`, and the attribute alone locks the field
        readOnly={readOnly ? true : undefined}
        required={required}
        aria-invalid={invalid ? 'true' : undefined}
        hidden={isShown}
        {...typedText(text)}
        onInput={onInput}
        onKeyDown={onFieldKey}
      />
      {isShown ? (
        <div className={s['preview']} role="region" aria-label={words.preview}>
          <Markdown text={text} {...viewer} />
        </div>
      ) : null}
    </div>
  );
}
