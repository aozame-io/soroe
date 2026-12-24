/** Starts the app in its page. */
import '@soroe/ui/fonts.css';
import '@soroe/ui/tokens.css';
import { jsx, render } from '#jsx';

import { App } from './app';
import { createSession } from './session';
import { languageOf, wordsIn } from './words';

import './page.css';

const language = languageOf(navigator.languages);
const root = document.querySelector('#app');
document.documentElement.lang = language;
const words = wordsIn(language);
if (root !== null) render(jsx(App, { language, words, session: createSession(words) }), root);

// It opens without a network from the second time on. Without it, the app still works
try {
  await navigator.serviceWorker.register('./sw.js');
} catch (error) {
  console.warn('the app will not open offline', error);
}
