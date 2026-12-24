/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SearchIcon } from '#icons';
import { useEffect, useId, useMemo, useState } from '#jsx';

import { cx } from '../../src/dom';
import { TextField } from '../field';
import { lookOf, type LookProps } from '../look';
import { SegmentedControl } from '../toggle';
import type { ColorSwatch } from './colorSwatches';
import { useLocale, useWords } from './context';
import { emojiLanguage } from './emojiLoad';
import { IconCells, type IconSection } from './iconCells';
import { IconColors } from './iconColors';
import {
  ICON_COLORS,
  ICON_STYLES,
  iconStyleVars,
  searchIcons,
  TEXT_COLOR,
  type IconStyle,
  type IconValue,
} from './iconList';
import { loadIcons } from './iconLoad';
import { inputOf, type FieldEvent } from './input';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState } from './loadState';
import { PickedIcon } from './pickedIcon';
import { useLoaded } from './useLoaded';
import { usePickerCells } from './usePickerCells';

import e from './emojiPicker.module.css';
import s from './iconPicker.module.css';

export type IconPickerProps = Omit<LookProps, 'size'> & {
  /** The icon that is chosen, with its style and its color. `null` for none yet. With it, change it in `onChange`. */
  value?: IconValue | null;
  defaultValue?: IconValue;
  /** Called with the icon that was pressed, and when the style or the color of the chosen icon changes. */
  onChange?: (value: Required<IconValue>) => void;
  /** Called only when an icon is pressed, after `onChange`: to close a popup of the app's own. */
  onPick?: (value: Required<IconValue>) => void;
  /** The name of the picker for screen readers. `Icon` in the language of the app without it. */
  label?: string;
  /** The language of the names and of the search: Japanese, Chinese, or English for any other. */
  locale?: string;
  /** Only these icons, by their names in `@soroe/icons`: `['StarIcon', 'HeartIcon']`. */
  icons?: readonly string[];
  /** The styles to choose from. With only one, every icon has it and there is no choice. */
  iconStyles?: readonly IconStyle[];
  /** The colors to choose from beside that of the text, in place of the seven that come along. */
  colors?: readonly ColorSwatch[];
  /** Takes away the button for any other color. With `colors={[]}`, icons have the color of the text. */
  onlyColors?: boolean;
  /** Puts the focus in the search field when the picker shows: in a popup of the app's own. */
  autoFocus?: boolean;
};

/**
 * The icons of `@soroe/icons` to choose from, for what the users of an app make themselves: a folder, a
 * label, a project. They search by name in the language of the app, and choose a style and a color.
 * Keep the value, and draw it with `PickedIcon`. For a button that opens it, take `IconPickerButton`.
 */
export function IconPicker({
  value,
  defaultValue,
  onChange,
  onPick,
  label,
  locale,
  icons,
  iconStyles = ICON_STYLES,
  colors,
  onlyColors = false,
  autoFocus = false,
  ...look
}: IconPickerProps) {
  const all = useWords();
  const words = all.iconPicker;
  const id = useId();
  const { value: set, isFailed, retry } = useLoaded(emojiLanguage(useLocale(locale)), loadIcons);
  const [query, setQuery] = useState('');
  /** Also the style and the color that are set before there is an icon. */
  const [own, setOwn] = useState<Partial<IconValue>>(defaultValue ?? {});
  const isSearching = query.trim() !== '';
  const chosen = value === undefined ? own.name : value?.name;
  const color = value?.color ?? own.color ?? TEXT_COLOR;
  const wanted = value?.iconStyle ?? own.iconStyle;
  const iconStyle =
    wanted !== undefined && iconStyles.includes(wanted) ? wanted : (iconStyles[0] ?? 'line');

  const sections = useMemo((): IconSection[] => {
    const shown = (set?.all ?? []).filter(
      ({ name }) => icons === undefined || icons.includes(name),
    );
    if (isSearching)
      return [{ id: 'found', title: words.groups.found, items: searchIcons(shown, query) }];
    const titles: Record<string, string> = words.groups;
    return [...Map.groupBy(shown, ({ group }) => group)].map(([group, items]) => ({
      id: group,
      title: titles[group] ?? group,
      items,
    }));
  }, [set, icons, isSearching, query, words]);
  const cells = useMemo(
    () =>
      set === undefined ? null : (
        <IconCells id={id} sections={sections} drawings={set.drawings} chosen={chosen} />
      ),
    [id, sections, set, chosen],
  );
  const count = sections.reduce((sum, section) => sum + section.items.length, 0);

  const change = (next: Partial<IconValue>): Required<IconValue> | undefined => {
    const now = { name: chosen, iconStyle, color, ...next };
    setOwn({
      iconStyle: now.iconStyle,
      color: now.color,
      ...(now.name === undefined ? {} : { name: now.name }),
    });
    if (now.name === undefined) return undefined;
    const changed = { ...now, name: now.name };
    onChange?.(changed);
    return changed;
  };
  const choose = (cell: HTMLElement): void => {
    const changed = change({ name: cell.dataset['icon'] ?? '' });
    if (changed !== undefined) onPick?.(changed);
  };
  const { rootRef, bodyRef, stopAt, onCellKey, onSearchKey } = usePickerCells({
    selector: '[data-icon]',
    first: '[aria-pressed="true"]',
    query,
    autoFocus,
    choose,
  });
  // The chosen icon is in sight when the picker opens
  useEffect(() => {
    const body = bodyRef.current;
    const cell = body?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (body === null || cell === null || cell === undefined) return;
    body.scrollTop = Math.max(0, cell.offsetTop - body.clientHeight / 2);
  }, [set, bodyRef]);

  const load = loadState(all, {
    loading: set === undefined,
    error: isFailed ? words.failed : undefined,
  });
  const swatches =
    colors ??
    ICON_COLORS.map(({ name, value: code }) => ({ value: code, title: words.colors[name] }));
  const looks: Record<string, string> = { ...iconStyleVars(iconStyle), '--picked-color': color };
  const hasColors = swatches.length > 0 || !onlyColors;
  return (
    <div
      {...lookOf(cx(e['picker'], s['picker']), look)}
      ref={rootRef}
      role="group"
      aria-label={label ?? words.icon}
    >
      <div className={e['head']}>
        <TextField
          className={e['search']}
          type="search"
          aria-label={words.search}
          placeholder={words.search}
          autoComplete="off"
          enterKeyHint="search"
          before={<SearchIcon />}
          value={query}
          onInput={(event: FieldEvent) => setQuery(inputOf(event)?.value ?? '')}
          onKeyDown={onSearchKey}
        />
      </div>
      <div className={s['looks']}>
        {iconStyles.length < 2 ? null : (
          <SegmentedControl
            className={s['styles']}
            label={words.style}
            items={iconStyles.map((style) => ({
              id: style,
              title: (
                <span className={s['style']} title={words.styles[style]}>
                  <PickedIcon name="StarIcon" iconStyle={style} label={words.styles[style]} />
                </span>
              ),
            }))}
            selected={iconStyle}
            onSelect={(style) => {
              change({ iconStyle: style });
            }}
          />
        )}
        {hasColors ? (
          <IconColors
            color={color}
            onColor={(next) => {
              change({ color: next });
            }}
            swatches={swatches}
            anyColor={!onlyColors}
          />
        ) : null}
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- the buttons in it are pressed; this hears them all */}
      <div
        ref={bodyRef}
        className={cx(e['body'], s['body'])}
        style={looks}
        aria-busy={load.busy}
        onKeyDown={onCellKey}
        onClick={(event: { target: unknown }) => {
          const cell = event.target instanceof Element ? event.target.closest('[data-icon]') : null;
          if (!(cell instanceof HTMLElement)) return;
          stopAt(cell);
          choose(cell);
        }}
      >
        {cells}
        {isSearching && set !== undefined && count === 0 ? (
          <div className={s['none']}>{all.found(0)}</div>
        ) : null}
        {load.said === null ? null : (
          <div className={e['state']}>
            <LoadLine state={load} onRetry={retry} block />
          </div>
        )}
      </div>
      <VisuallyHidden status>{load.said ?? (isSearching ? all.found(count) : '')}</VisuallyHidden>
    </div>
  );
}
