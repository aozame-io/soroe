/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The size fields above the canvas and the handles around the preview (./viewportResize.ts). */
import { useState } from '#preact';
import { AspectRatioIcon, RotateDeviceIcon, UndoIcon } from '#ui/icons';
import { TextField, ToolButton, ToolSelect, ToolSeparator } from '#ui/jsx';

import { MAX_SIDE, MIN_SIDE } from '../../../shared/viewport/options';
import { t } from '../../common/i18n';
import { Icon } from '../icon';
import { DeviceTools, type DeviceToolsProps } from '../toolbar/deviceTools';
import { RATIOS, type Side, type Size } from './viewportSize';

import s from './viewportFrame.module.css';

type SizeFieldProps = {
  label: string;
  /** The letter before the field. */
  short: string;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
};

/** A number that counts once it is complete: on Enter, on leaving the field, or by the arrow keys. */
function SizeField({ label, short, value, disabled, onChange }: SizeFieldProps) {
  const [draft, setDraft] = useState<string>();
  const drop = (input: HTMLInputElement): void => {
    setDraft(undefined);
    input.value = String(value);
  };
  const set = (input: HTMLInputElement, next: number): void => {
    drop(input);
    if (Number.isFinite(next) && next !== value) onChange(next);
  };
  return (
    <label class={s['field']} title={label}>
      <span aria-hidden="true">{short}</span>
      <TextField
        className={s['number']}
        inputMode="numeric"
        aria-label={label}
        autocomplete="off"
        value={draft ?? String(value)}
        disabled={disabled}
        onInput={(e) => setDraft(e.currentTarget.value)}
        onBlur={(e) => set(e.currentTarget, Number.parseFloat(e.currentTarget.value))}
        onKeyDown={(e) => {
          const input = e.currentTarget;
          const step = e.shiftKey ? 10 : 1;
          const typed = Number.parseFloat(input.value);
          const from = Number.isFinite(typed) ? typed : value;
          if (e.key === 'Enter') set(input, typed);
          else if (e.key === 'Escape') drop(input);
          else if (e.key === 'ArrowUp') set(input, from + step);
          else if (e.key === 'ArrowDown') set(input, from - step);
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      />
    </label>
  );
}

type ViewportBarProps = {
  size: Size;
  /** The size of a device, which is not changed: only a size of one's own is. */
  fixed: boolean;
  /** The story sets the viewport. */
  locked: boolean;
  /** The ratio that is kept: `''`, `keep` or one of `RATIOS`. */
  ratio: string;
  onSize: (side: 'w' | 'h', value: number) => void;
  onRatio: (id: string) => void;
  onRotate: () => void;
  device: DeviceToolsProps;
  /** The device to go back to, after its size was changed by hand. */
  back: string | undefined;
  onBack: () => void;
};

export function ViewportBar(props: ViewportBarProps) {
  const { size, fixed, locked, ratio, onSize, onRatio, onRotate, device, back, onBack } = props;
  const lockedText = t('Set by this story (globals)');
  return (
    <div class={s['bar']} role="group" aria-label={t('Viewport size')}>
      {fixed ? (
        <span class={s['fixed-size']}>{`${String(size.w)} × ${String(size.h)}`}</span>
      ) : (
        <>
          <SizeField
            label={t('Viewport width')}
            short={t('W')}
            value={size.w}
            disabled={locked}
            onChange={(w) => onSize('w', w)}
          />
          <span aria-hidden="true">×</span>
          <SizeField
            label={t('Viewport height')}
            short={t('H')}
            value={size.h}
            disabled={locked}
            onChange={(h) => onSize('h', h)}
          />
        </>
      )}
      <ToolButton
        icon={<RotateDeviceIcon />}
        label={locked ? lockedText : t('Rotate viewport')}
        onClick={onRotate}
        disabled={locked}
      />
      <DeviceTools {...device} />
      {fixed ? null : (
        <>
          <ToolSeparator />
          <ToolSelect
            label={t('Aspect ratio')}
            title={locked ? lockedText : t('Keep the ratio of width and height')}
            prefix={<Icon name={AspectRatioIcon} />}
            items={[
              { value: '', title: t('Free ratio') },
              { value: 'keep', title: t('Keep the current ratio') },
              ...RATIOS.map((id) => ({ value: id, title: id })),
            ]}
            value={ratio}
            disabled={locked}
            onChange={onRatio}
          />
        </>
      )}
      {back === undefined ? null : (
        <ToolButton
          icon={<UndoIcon />}
          label={t('Back to {name}', { name: back })}
          onClick={onBack}
        />
      )}
    </div>
  );
}

type ViewportHandlesProps = {
  size: Size;
  onDrag: (side: Side, e: PointerEvent) => void;
  onStep: (side: 'w' | 'h', e: KeyboardEvent) => void;
};

/** The edges take the keyboard too; the corner is for the pointer only, as it only does both at once. */
export function ViewportHandles({ size, onDrag, onStep }: ViewportHandlesProps) {
  const edge = (side: 'w' | 'h', label: string) => (
    <div
      class={side === 'w' ? s['handle-w'] : s['handle-h']}
      role="separator"
      tabIndex={0}
      title={t('Drag or use the arrow keys to resize')}
      aria-label={label}
      aria-orientation={side === 'w' ? 'vertical' : 'horizontal'}
      aria-valuemin={MIN_SIDE}
      aria-valuemax={MAX_SIDE}
      aria-valuenow={size[side]}
      aria-valuetext={`${String(size.w)} × ${String(size.h)}`}
      onPointerDown={(e) => onDrag(side, e)}
      onKeyDown={(e) => onStep(side, e)}
    />
  );
  return (
    <>
      {edge('w', t('Viewport width handle'))}
      {edge('h', t('Viewport height handle'))}
      <div class={s['handle-corner']} aria-hidden="true" onPointerDown={(e) => onDrag('both', e)} />
    </>
  );
}
