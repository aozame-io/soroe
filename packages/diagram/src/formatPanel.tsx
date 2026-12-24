/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
} from '#icons';
import { Choice, Muted, ToolButton } from '#soroe-ui';

import { AboutPart } from './aboutPart';
import { ArrangePart } from './arrangePart';
import { BendPart } from './bendPart';
import { BpmnPart } from './bpmnPart';
import { ContainerPart } from './containerPart';
import type { Commands } from './editor/commands';
import { lookSeen, withTableLook, withTableText } from './editor/tableLooks';
import { ChooseRow, ColorRow, NumberRow } from './fields';
import { LinePart, PagePart, PlacePart, type PanelProps, type SomeProps } from './formatParts';
import { LayerRow, LayersPart } from './layersPart';
import { LayoutPart } from './layoutPart';
import { dashName, DASHES } from './looks';
import { SKETCH_FILLS, type Look, type Shape, type TextLook } from './model';
import { RulesPart } from './rulesPart';
import { canRound } from './shapes/forms';
import { CELL } from './shapes/tables';
import { swatchesOf } from './swatches';
import { TablePart } from './tablePart';

import s from './panel.module.css';

function LookPart({
  editor,
  words,
  ids,
  look,
  shape,
  byRule,
}: SomeProps & { look: Look; shape: Shape | undefined; byRule: boolean }) {
  const set = (change: Partial<Look>, group?: string): void => {
    editor.edit((page) => withTableLook(page, ids, change), group === undefined ? {} : { group });
  };
  const colors = { swatches: swatchesOf(words.colorNames), swatchesLabel: words.swatches };
  return (
    <section className={s['part']} aria-label={words.look}>
      <h3 className={s['title']}>{words.look}</h3>
      {byRule ? <Muted>{words.byRule}</Muted> : null}
      {shape === undefined ? null : (
        <ColorRow
          {...colors}
          label={words.fill}
          value={look.fill}
          standard="#ffffff"
          onChange={(fill) => set({ fill, gradient: undefined }, 'fill')}
        />
      )}
      <ColorRow
        {...colors}
        label={words.stroke}
        value={look.stroke}
        standard="#000000"
        onChange={(stroke) => set({ stroke }, 'stroke')}
      />
      <NumberRow
        label={words.strokeWidth}
        value={look.strokeWidth}
        min={0}
        max={100}
        step={0.5}
        onChange={(strokeWidth) => set({ strokeWidth }, 'width')}
      />
      <ChooseRow
        label={words.dash}
        value={dashName(look.dash)}
        options={[
          ['solid', words.dashes.solid],
          ['dashed', words.dashes.dashed],
          ['dotted', words.dashes.dotted],
        ]}
        onChange={(name) => set({ dash: DASHES[name] ?? [] })}
      />
      <NumberRow
        label={words.opacity}
        value={look.opacity * 100}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(percent) => set({ opacity: percent / 100 }, 'opacity')}
      />
      <div className={s['checks']}>
        {shape === undefined || canRound(shape.shape) ? (
          <Choice
            type="checkbox"
            checked={look.rounded}
            onChange={(rounded: boolean) => set({ rounded })}
          >
            {words.rounded}
          </Choice>
        ) : null}
        {shape === undefined ? null : (
          <Choice
            type="checkbox"
            checked={look.shadow}
            onChange={(shadow: boolean) => set({ shadow })}
          >
            {words.shadow}
          </Choice>
        )}
        <Choice
          type="checkbox"
          checked={look.sketch !== undefined}
          onChange={(on: boolean) => set({ sketch: on ? { fill: 'hachure' } : undefined })}
        >
          {words.sketch}
        </Choice>
      </div>
      {shape === undefined || look.sketch === undefined ? null : (
        <ChooseRow
          label={words.sketchFill}
          value={look.sketch.fill}
          options={SKETCH_FILLS.map((fill) => [fill, words.sketchFills[fill]])}
          onChange={(to) => {
            const fill = SKETCH_FILLS.find((one) => one === to) ?? 'hachure';
            set({ sketch: { ...look.sketch, fill } });
          }}
        />
      )}
    </section>
  );
}

function TextPart({
  editor,
  words,
  ids,
  look,
  shape,
}: SomeProps & { look: TextLook; shape: Shape | undefined }) {
  const set = (change: Partial<TextLook>, group?: string): void => {
    editor.edit((page) => withTableText(page, ids, change), group === undefined ? {} : { group });
  };
  const aligns = [
    { to: 'left', icon: <AlignLeftIcon /> },
    { to: 'center', icon: <AlignCenterIcon /> },
    { to: 'right', icon: <AlignRightIcon /> },
  ] as const;
  const { top, middle, bottom } = words.valigns;
  return (
    <section className={s['part']} aria-label={words.text}>
      <h3 className={s['title']}>{words.text}</h3>
      <div className={s['tools']}>
        <ToolButton
          icon={<BoldIcon />}
          label={words.bold}
          pressed={look.bold}
          onClick={() => set({ bold: !look.bold })}
        />
        <ToolButton
          icon={<ItalicIcon />}
          label={words.italic}
          pressed={look.italic}
          onClick={() => set({ italic: !look.italic })}
        />
        <ToolButton
          icon={<UnderlineIcon />}
          label={words.underline}
          pressed={look.underline}
          onClick={() => set({ underline: !look.underline })}
        />
      </div>
      <div className={s['tools']} role="group" aria-label={words.align}>
        {aligns.map(({ to, icon }) => (
          <ToolButton
            key={to}
            icon={icon}
            label={words.aligns[to]}
            pressed={look.align === to}
            onClick={() => set({ align: to })}
          />
        ))}
      </div>
      {shape === undefined ? null : (
        <ChooseRow
          label={words.valign}
          value={look.valign}
          options={[
            ['top', top],
            ['middle', middle],
            ['bottom', bottom],
          ]}
          onChange={(to) => {
            if (to === 'top' || to === 'middle' || to === 'bottom') set({ valign: to });
          }}
        />
      )}
      <NumberRow
        label={words.fontSize}
        value={look.size}
        min={1}
        max={400}
        onChange={(size) => set({ size }, 'size')}
      />
      <ColorRow
        label={words.textColor}
        value={look.color}
        swatches={swatchesOf(words.colorNames)}
        swatchesLabel={words.swatches}
        onChange={(color) => {
          if (color !== undefined) set({ color }, 'color');
        }}
      />
    </section>
  );
}

/** How the chosen things look and where they are; with nothing chosen, the page. */
export function FormatPanel({
  editor,
  commands,
  words,
  math,
}: PanelProps & { commands: Commands; math: boolean }) {
  const chosen = editor.chosen();
  const shape = chosen.find((thing) => thing.kind === 'shape');
  const line = chosen.find((thing) => thing.kind === 'line');
  const first = shape ?? line;
  if (first === undefined)
    return (
      <>
        <PagePart editor={editor} words={words} math={math} />
        <RulesPart editor={editor} commands={commands} words={words} />
        <LayoutPart commands={commands} words={words} />
        <LayersPart editor={editor} words={words} />
      </>
    );
  const ids = editor.selection();
  const some = { editor, words, ids };
  const look = shape === undefined ? first.look : lookSeen(editor.page(), shape);
  const { placed, lines } = editor.scene();
  const isRuled = (placed.get(first.id) ?? lines.get(first.id))?.ruled !== undefined;
  const isCell = shape?.shape === CELL;
  return (
    <>
      <TablePart commands={commands} words={words} />
      <ArrangePart commands={commands} words={words} />
      <LayoutPart commands={commands} words={words} />
      <LayerRow {...some} />
      {shape === undefined ? null : <BpmnPart {...some} shape={shape} />}
      <LookPart {...some} look={look} shape={shape} byRule={isRuled} />
      {line === undefined ? null : <LinePart {...some} line={line} />}
      {line === undefined ? null : <BendPart {...some} commands={commands} line={line} />}
      <TextPart {...some} look={first.textLook} shape={shape} />
      {shape === undefined || isCell ? null : (
        <ContainerPart {...some} commands={commands} shape={shape} />
      )}
      {shape !== undefined && chosen.length === 1 && !isCell ? (
        <PlacePart {...some} shape={shape} />
      ) : null}
      {chosen.length === 1 ? <AboutPart {...some} commands={commands} thing={first} /> : null}
    </>
  );
}
