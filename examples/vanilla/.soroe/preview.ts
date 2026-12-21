import { definePreview } from '@soroe/soroe';

/**
 * The project's annotations as a CSF Factory (Storybook's CSF 4). Stories made from it
 * (`preview.meta(…).story(…)`) are typed from the component and these annotations.
 */
export default definePreview({
  parameters: { a11y: { test: 'error' } },
});
