/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SlidersIcon } from '#icons';
import { useLayoutEffect, useRef, useState } from '#jsx';

import { emulatePage, type PageConditions, type PageEmulator, type Vision } from '../../page/index';
import { Select } from '../field';
import { MenuField } from '../menu';
import { ToolMenu } from '../toolbar';
import { useWords } from './context';

import s from './pageTools.module.css';

const TEXT_SIZES = [0.75, 1.25, 1.5, 2];
const SPEEDS = [0.25, 0.1];
const VISIONS = [
  'deuteranopia',
  'protanopia',
  'tritanopia',
  'achromatopsia',
  'blurred',
  'reducedContrast',
] as const satisfies Vision[];
const ON = {
  reducedMotion: { reducedMotion: 'reduce' },
  contrast: { contrast: 'more' },
  print: { media: 'print' },
} as const satisfies Record<string, PageConditions>;
const OFF = { reducedMotion: 'reducedMotion', contrast: 'contrast', print: 'media' } as const;
type Toggle = keyof typeof ON;
const TOGGLES = ['reducedMotion', 'contrast', 'print'] as const satisfies Toggle[];

const percent = (factor: number): string => `${String(Math.round(factor * 100))}%`;
/** What was picked in a list whose first row leaves it to the device. */
const numberOf = (text: string): number | undefined => (text === '' ? undefined : Number(text));

type Row = {
  label: string;
  value: string | number | undefined;
  options: readonly (readonly [value: string | number, title: string])[];
  onPick: (value: string) => void;
};

/** The menu that shows the page in the dark, with larger text, as someone color blind sees it. */
export function PageLook() {
  const words = useWords();
  const { look } = words;
  const [now, setNow] = useState<PageConditions>({});
  const pageRef = useRef<PageEmulator | undefined>(undefined);
  const change = (next: PageConditions): void => setNow((before) => ({ ...before, ...next }));
  const isChanged = Object.values(now).some((value) => value !== undefined);
  useLayoutEffect(() => {
    // Nothing of the page is touched before someone asks for it
    if (isChanged) pageRef.current ??= emulatePage();
    pageRef.current?.apply(now);
  }, [now, isChanged]);
  useLayoutEffect(
    () => () => {
      pageRef.current?.stop();
      pageRef.current = undefined;
    },
    [],
  );
  const rows: Row[] = [
    {
      label: look.colorScheme,
      value: now.colorScheme,
      options: [
        ['light', look.light],
        ['dark', look.dark],
      ],
      onPick: (value) =>
        change({ colorScheme: value === 'light' || value === 'dark' ? value : undefined }),
    },
    {
      label: look.textSize,
      value: now.textScale,
      options: TEXT_SIZES.map((size) => [size, percent(size)]),
      onPick: (value) => change({ textScale: numberOf(value) }),
    },
    {
      label: look.vision,
      value: now.vision,
      options: VISIONS.map((name) => [name, look.visions[name]]),
      onPick: (value) => change({ vision: VISIONS.find((name) => name === value) }),
    },
    {
      label: look.animations,
      value: now.animationSpeed,
      options: [...SPEEDS.map((speed) => [speed, percent(speed)] as const), [0, look.stopped]],
      onPick: (value) => change({ animationSpeed: numberOf(value) }),
    },
  ];
  return (
    <ToolMenu
      icon={<SlidersIcon />}
      label={words.pageTool.look}
      items={TOGGLES.map((id) => ({
        id,
        title: look[id],
        checked: now[OFF[id]] !== undefined,
      }))}
      onToggle={(id, checked) => {
        const toggle = TOGGLES.find((name) => name === id);
        if (toggle !== undefined) change(checked ? ON[toggle] : { [OFF[toggle]]: undefined });
      }}
    >
      {rows.map(({ label, value, options, onPick }) => (
        <MenuField key={label} label={label}>
          <Select
            size="s"
            className={s['choice']}
            value={value === undefined ? '' : String(value)}
            onChange={(e: { currentTarget: EventTarget | null }) => {
              if (e.currentTarget instanceof HTMLSelectElement) onPick(e.currentTarget.value);
            }}
          >
            <option value="">{look.asIs}</option>
            {options.map(([option, title]) => (
              <option key={option} value={String(option)}>
                {title}
              </option>
            ))}
          </Select>
        </MenuField>
      ))}
    </ToolMenu>
  );
}
