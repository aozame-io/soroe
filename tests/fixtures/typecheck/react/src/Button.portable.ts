import type { A11yResults } from '@soroe/addon-a11y';
import { composeStories, setProjectAnnotations } from '@soroe/soroe';

import preview from '../.soroe/preview';
import * as stories from './Button.stories';

setProjectAnnotations(preview);

export const { Primary, Clicked } = composeStories(stories);

export const violations = (results: A11yResults): number => results.violations.length;
