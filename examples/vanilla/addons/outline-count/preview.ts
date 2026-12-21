/** Preview half: runs in the canvas iframe, with the same exports as a preview file. */
import type { Decorator } from '@soroe/soroe';
import { addons, useEffect, useGlobals } from '@soroe/soroe/preview-api';

import { EVENTS, GLOBAL_KEY } from './constants';

const CLASS = 'outline-count-outline';
const style = document.createElement('style');
style.textContent = `.${CLASS} * { outline: 1px solid rgb(0 120 212 / 60%); }`;
document.head.append(style);

const channel = addons.getChannel();

// Capitalized, like a component, so that hooks may be called in it.
const WithOutline: Decorator = (Story, { canvasElement }) => {
  const [globals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  useEffect(() => {
    canvasElement.classList.toggle(CLASS, active);
    channel.emit(EVENTS.RESULT, canvasElement.querySelectorAll('*').length);
    return () => canvasElement.classList.remove(CLASS);
  }, [active, canvasElement]);
  return Story();
};

export const decorators = [WithOutline];
export const initialGlobals = { [GLOBAL_KEY]: false };
