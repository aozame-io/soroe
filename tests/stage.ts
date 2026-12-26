/** Draws one component of the manager alone, with the Preact that Soroe has in vendor/. */
import { jsx, render } from '../vendor/preact';
import { stageOf } from './stageOf';

export const { draw, clear, all, one, named } = stageOf({ jsx, render });
