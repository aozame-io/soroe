/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The device's tools in the size bar, and what is dragged to turn it. */
import { type DeviceAngle, deviceAngleId, deviceAngles } from '#ui/devices';
import { AngleIcon, DevicesIcon, Rotate3dIcon } from '#ui/icons';
import { ToolButton, ToolSelect, TurnPad, UiProvider } from '#ui/jsx';

import { currentLocale, t } from '../../common/i18n';
import { isFront } from '../canvas/deviceFrame';
import { Icon } from '../icon';

import s from '../canvas/viewportFrame.module.css';

const angleText = ({ x, y }: DeviceAngle): string => t('Turned {y}°, tipped {x}°', { x, y });

export type DeviceToolsProps = {
  /** The preview is shown in a drawn device. */
  framed: boolean;
  onFramed: () => void;
  /** The device can be turned: it is drawn, and not beside another one. */
  canTurn: boolean;
  /** A drag on the device turns it, instead of going to the story. */
  turning: boolean;
  onTurning: () => void;
  angle: DeviceAngle;
  onAngle: (angle: DeviceAngle) => void;
};

export function DeviceTools(props: DeviceToolsProps) {
  const { framed, onFramed, canTurn, turning, onTurning, angle, onAngle } = props;
  const id = deviceAngleId(angle);
  const names = {
    front: t('From the front'),
    left: t('From the left'),
    right: t('From the right'),
    above: t('From above'),
    below: t('From below'),
    corner: t('From a corner'),
  };
  return (
    <>
      <ToolButton
        icon={<DevicesIcon />}
        label={t('Device frame')}
        onClick={onFramed}
        pressed={framed}
      />
      {canTurn ? (
        <>
          <ToolButton
            icon={<Rotate3dIcon />}
            label={t('Turn the device by dragging')}
            onClick={onTurning}
            pressed={turning}
          />
          <ToolSelect
            label={t('Angle')}
            title={t('Look at the device from another side')}
            prefix={<Icon name={AngleIcon} />}
            items={[
              ...Object.entries(names).map(([value, title]) => ({ value, title })),
              ...(id === undefined ? [{ value: 'own', title: t('Own angle') }] : []),
            ]}
            value={id ?? 'own'}
            onChange={(value) => {
              const picked = Object.entries(deviceAngles).find(([key]) => key === value);
              if (picked !== undefined) onAngle(picked[1]);
            }}
          />
          <span class={s['angle']}>{isFront(angle) ? '' : angleText(angle)}</span>
        </>
      ) : null}
    </>
  );
}

type DeviceTurnPadProps = Pick<DeviceToolsProps, 'angle' | 'onAngle'>;

/** Lies over the device while it is turned by hand. */
export function DeviceTurnPad({ angle, onAngle }: DeviceTurnPadProps) {
  const locale = currentLocale();
  const words = {
    turnDevice: () => t('Turn the device'),
    turnDeviceHow: t('Drag or use the arrow keys to turn, double-click or Home for the front'),
    deviceAngle: (x: number, y: number) => angleText({ x, y }),
  };
  // The theme is Soroe's own, so the provider brings only the words
  return (
    <UiProvider page={false} styles={false} locale={locale} words={{ [locale]: words }}>
      <TurnPad className={s['turn-pad']} angle={angle} onAngle={onAngle} />
    </UiProvider>
  );
}
