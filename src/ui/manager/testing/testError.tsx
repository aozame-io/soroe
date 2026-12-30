/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { Button, Dialog, DialogActions, ErrorBox } from '#ui/jsx';

import type { TestWidgetState } from '../../../shared/status/testWidgetState';
import { t } from '../../common/i18n';

import s from './testWidget.module.css';

type TestErrorProps = {
  error: NonNullable<TestWidgetState['fatalError']>;
  close: () => void;
  onRerun: () => void;
};

/** Why the run did not complete, with a button to try again. */
export function TestError({ error, close, onRerun }: TestErrorProps) {
  const { message, stack } = error;
  // Most stacks start with the message
  const text =
    stack?.includes(message) === true
      ? stack
      : [message, stack].filter((part) => part !== undefined).join('\n');
  return (
    <Dialog id="soroe-test-error" title={t('Test error details')} wide>
      <ErrorBox className={s['test-error']}>{text}</ErrorBox>
      <DialogActions>
        <Button onClick={close}>{t('Close')}</Button>
        <Button
          onClick={() => {
            close();
            onRerun();
          }}
        >
          {t('Rerun')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
