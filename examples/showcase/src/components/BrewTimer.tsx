import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';

export type BrewTimerProps = { running?: boolean };

/** Turns while the coffee brews, and writes what happens to the console. */
export function BrewTimer({ running: initial = false }: BrewTimerProps) {
  const { t } = useTranslation();
  const [running, setRunning] = useState(initial);
  return (
    <div className="timer">
      <div className={running ? 'timer__cup timer__cup--running' : 'timer__cup'} />
      <p role="status">{running ? t('brewing') : t('readyToBrew')}</p>
      <div className="timer__buttons">
        <Button
          label={running ? t('stop') : t('start')}
          variant="primary"
          onClick={() => {
            // oxlint-disable-next-line no-console -- what the Console panel shows
            console.info(running ? 'timer stopped' : 'timer started', { at: new Date() });
            if (!running) console.warn(t('coldKettle'));
            setRunning(!running);
          }}
        />
      </div>
    </div>
  );
}
