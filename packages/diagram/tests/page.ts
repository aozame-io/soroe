/** Draws a component of the editor alone, with the Preact that an app installs beside it. */
import { render } from 'preact';
import { jsx } from 'preact/jsx-runtime';

import { stageOf } from '../../../tests/stageOf';

export const { draw, clear, all, one, named } = stageOf({ jsx, render });
