/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { EyedropperIcon, InspectIcon, RulerIcon, type Icon as Drawing } from '#icons';
import { useLayoutEffect, useRef, useState } from '#jsx';

import {
  FORMATS,
  formatColor,
  inspectPage,
  measurePage,
  pickColor,
  variablesWith,
  type PickedColor,
} from '../../page/index';
import { cx } from '../../src/dom';
import { ToolButton } from '../toolbar';
import { useWords } from './context';
import { CopyButton } from './copyButton';
import { PageLook } from './pageLook';

import s from './pageTools.module.css';

export type PageTool = 'measure' | 'inspect' | 'color' | 'look';

export type PageToolsProps = {
  /** The tools in the bar, in this order. */
  tools?: readonly PageTool[];
  /** Told the color that was picked, and the element it was read from where the browser has no eyedropper. */
  onPick?: (picked: PickedColor) => void;
  className?: string | undefined;
};

/** Those that are on or off. */
type Pressed = Exclude<PageTool, 'look'>;
const TOOLS = ['measure', 'inspect', 'color', 'look'] as const;
const ICONS: Record<Pressed, Drawing> = {
  measure: RulerIcon,
  inspect: InspectIcon,
  color: EyedropperIcon,
};
const START = { measure: measurePage, inspect: inspectPage } as const;
const MAX_VARIABLES = 8;

type Result = { picked: PickedColor; variables: readonly string[] };

/**
 * A bar with tools for looking at the page of the app itself: measure elements and the space between
 * them, see their styles, pick a color, and see it in the dark, with larger text or as someone color
 * blind does. For designers and reviewers, on a preview of the app.
 */
export function PageTools({ tools = TOOLS, onPick, className }: PageToolsProps) {
  const words = useWords();
  const [tool, setTool] = useState<Pressed | undefined>(undefined);
  const [result, setResult] = useState<Result | undefined>(undefined);
  const toldRef = useRef(onPick);
  useLayoutEffect(() => {
    toldRef.current = onPick;
  });
  const said = words.pageTexts;
  useLayoutEffect(() => {
    if (tool === undefined) return undefined;
    if (tool !== 'color') return START[tool]({ words: said });
    const stopping = new AbortController();
    const { signal } = stopping;
    const pick = async (): Promise<void> => {
      const picked = await pickColor({ words: said, signal });
      if (signal.aborted) return;
      setTool(undefined);
      if (picked === undefined) return;
      const variables = variablesWith(picked.color, picked.element ?? document.body);
      setResult({ picked, variables });
      toldRef.current?.(picked);
    };
    void pick();
    return () => stopping.abort();
  }, [tool, said]);
  return (
    <div
      className={cx(s['tools'], className)}
      role="group"
      aria-label={words.pageTools}
      // The tools leave this bar alone
      data-soroe-tools=""
    >
      <span key="bar" className={s['bar']}>
        {tools.map((name) => {
          if (name === 'look') return <PageLook key={name} />;
          const Drawn = ICONS[name];
          return (
            <ToolButton
              key={name}
              icon={<Drawn />}
              label={words.pageTool[name]}
              pressed={name === tool}
              onClick={() => setTool((now) => (now === name ? undefined : name))}
            />
          );
        })}
      </span>
      {result === undefined ? null : <Picked key="picked" {...result} />}
    </div>
  );
}

function Picked({ picked, variables }: Result) {
  const words = useWords();
  const shown = variables.slice(0, MAX_VARIABLES);
  return (
    <div className={s['picked']}>
      <p className={s['title']} role="status">
        <span className={s['swatch']} aria-hidden="true">
          <span className={s['color']} style={{ background: picked.hex }} />
        </span>
        {`${words.pickedColor}: ${picked.hex}`}
      </p>
      <span className={s['values']} role="group" aria-label={words.copyColor}>
        {FORMATS.map((format) => {
          const value = formatColor(picked.color, format);
          return <CopyButton key={format} text={value} label={value} />;
        })}
      </span>
      {shown.length === 0 ? null : (
        <span className={s['values']} role="group" aria-label={words.colorVariables}>
          {shown.map((name) => (
            <CopyButton key={name} text={`var(${name})`} label={name} />
          ))}
        </span>
      )}
    </div>
  );
}
