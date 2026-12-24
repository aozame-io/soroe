/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ExternalIcon, PlusIcon, TrashIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';
import { Choice, Muted, TextArea, TextField, ToolButton } from '#soroe-ui';

import type { Commands } from './editor/commands';
import { patched } from './editor/edits';
import { valueOf, type FieldEvent, type KeyEvent } from './events';
import { ChooseRow, TextRow } from './fields';
import { isDataName } from './file/about';
import { targetOf, toPage } from './file/address';
import type { PanelProps } from './formatParts';
import type { About, Datum, Thing } from './model';
import type { DiagramWords } from './words';

import s from './panel.module.css';

type Change = (change: About, group?: string) => void;
type OneProps = { thing: Thing; words: DiagramWords; set: Change };

const ADDRESS = 'address';

function LinkRows({
  editor,
  commands,
  thing,
  words,
  set,
}: OneProps & PanelProps & { commands: Commands }) {
  const { pages } = editor.diagram();
  const link = thing.link ?? '';
  const target = targetOf(link);
  const page = target !== undefined && 'page' in target ? target.page : undefined;
  const canOpen = target !== undefined && commands.hasLink(thing.id);
  return (
    <>
      {pages.length < 2 && page === undefined ? null : (
        <ChooseRow
          label={words.linkTo}
          value={page === undefined ? ADDRESS : toPage(page)}
          options={[
            [ADDRESS, words.linkAddress],
            ...pages.map(({ id, name }) => [toPage(id), name] as const),
          ]}
          onChange={(to) => set({ link: to === ADDRESS ? undefined : to })}
        />
      )}
      {page === undefined || canOpen ? (
        <div className={s['layer']}>
          {page === undefined ? (
            <TextRow
              mayBeEmpty
              label={words.link}
              value={link}
              onChange={(next) => set({ link: next === '' ? undefined : next }, 'link')}
            />
          ) : null}
          {canOpen ? (
            <ToolButton
              icon={<ExternalIcon />}
              label={words.openLink}
              onClick={() => {
                commands.follow(thing.id);
              }}
            />
          ) : null}
        </div>
      ) : null}
      {link !== '' && target === undefined ? <Muted>{words.linkRefused}</Muted> : null}
    </>
  );
}

function TooltipRow({ thing, words, set }: OneProps) {
  const value = thing.tooltip ?? '';
  const ref = useRef<HTMLLabelElement>(null);
  useEffect(() => {
    const field = ref.current?.querySelector('textarea') ?? null;
    if (field !== null && field.value !== value) field.value = value;
  }, [value]);
  return (
    <label ref={ref} className={s['row']}>
      <span className={s['name']}>{words.tooltip}</span>
      <TextArea
        className={s['words']}
        rows={2}
        defaultValue={value}
        onInput={(event: FieldEvent) => {
          const typed = valueOf(event);
          set({ tooltip: typed === '' ? undefined : typed }, 'tooltip');
        }}
      />
    </label>
  );
}

function DataRows({ thing, words, set }: OneProps) {
  const data = thing.data ?? [];
  const [isRefused, setIsRefused] = useState(false);
  const [added, setAdded] = useState<string | undefined>(undefined);
  const nameRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // On to the value of what was just named
    if (added !== undefined)
      listRef.current?.querySelector<HTMLElement>('li:last-child input')?.focus();
  }, [added]);
  const put = (next: readonly Datum[], group?: string): void => {
    set({ data: next.length === 0 ? undefined : next }, group);
  };
  const add = (): void => {
    const field = nameRef.current?.querySelector('input') ?? null;
    const name = field?.value.trim() ?? '';
    const isNew = isDataName(name) && data.every((one) => one.name !== name);
    setIsRefused(!isNew);
    if (field === null || !isNew) return;
    field.value = '';
    put([...data, { name, value: '' }]);
    setAdded(name);
  };
  return (
    <>
      <h4 className={s['title']}>{words.data}</h4>
      {data.length === 0 ? null : (
        <ul ref={listRef} className={s['layers']}>
          {data.map(({ name, value }) => (
            <li key={name} className={s['layer']}>
              <TextRow
                mayBeEmpty
                label={name}
                value={value}
                onChange={(next) => {
                  const changed = data.map((one) =>
                    one.name === name ? { name, value: next } : one,
                  );
                  put(changed, `data ${name}`);
                }}
              />
              <ToolButton
                icon={<TrashIcon />}
                label={words.removeData(name)}
                onClick={() => put(data.filter((one) => one.name !== name))}
              />
            </li>
          ))}
        </ul>
      )}
      <div ref={nameRef} className={s['layer']}>
        <TextField
          aria-label={words.dataName}
          placeholder={words.dataName}
          invalid={isRefused}
          onInput={() => setIsRefused(false)}
          onKeyDown={(event: KeyEvent) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            add();
          }}
        />
        <ToolButton icon={<PlusIcon />} label={words.addData} onClick={add} />
      </div>
      <div role="status">{isRefused ? <Muted>{words.dataRefused}</Muted> : null}</div>
    </>
  );
}

/** Where a click on the chosen thing leads, and what is known about it. */
export function AboutPart(props: PanelProps & { commands: Commands; thing: Thing }) {
  const { editor, words, thing } = props;
  const set: Change = (change, group) => {
    editor.edit(
      (page) => patched(page, [thing.id], (one) => ({ ...one, ...change })),
      group === undefined ? {} : { group: `${thing.id} ${group}` },
    );
  };
  return (
    <section className={s['part']} aria-label={words.about}>
      <h3 className={s['title']}>{words.about}</h3>
      <LinkRows {...props} set={set} />
      <TooltipRow thing={thing} words={words} set={set} />
      <DataRows key={thing.id} thing={thing} words={words} set={set} />
      <Choice
        type="checkbox"
        checked={thing.placeholders === true}
        onChange={(placeholders: boolean) => set({ placeholders })}
      >
        {words.placeholders}
      </Choice>
    </section>
  );
}
