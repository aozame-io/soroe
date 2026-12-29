import { ProgressCircle } from '@najimu/ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';

export type FocusTimerProps = { running?: boolean };

/** Turns while someone works without a break, and writes what happens to the console. */
export function FocusTimer({ running: initial = false }: FocusTimerProps) {
  const { t } = useTranslation();
  const [running, setRunning] = useState(initial);
  return (
    <div className="timer">
      <div className={running ? 'timer__ring timer__ring--running' : 'timer__ring'} aria-hidden>
        <ProgressCircle size="l" label={t('focusing')} value={1} max={4} />
      </div>
      <p role="status">{running ? t('focusing') : t('readyToFocus')}</p>
      <div className="timer__buttons">
        <Button
          label={running ? t('stop') : t('start')}
          variant="primary"
          onClick={() => {
            // oxlint-disable-next-line no-console -- what the Console panel shows
            console.info(running ? 'timer stopped' : 'timer started', { at: new Date() });
            if (!running) console.warn(t('notificationsOn'));
            setRunning(!running);
          }}
        />
      </div>
    </div>
  );
}
