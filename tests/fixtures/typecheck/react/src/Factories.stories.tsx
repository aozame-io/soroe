import { definePreview } from '@soroe/soroe';

import { Button } from './Button';

const preview = definePreview({ parameters: { layout: 'centered' } });
const meta = preview.meta({ component: Button, args: { label: 'Button' } });

export const Small = meta.story({ args: { size: 'small' } });
