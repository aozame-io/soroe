/** What the stories of the diagram editor do alike, and the longer of their steps. */
import type { StoryObj } from '@soroe/soroe';
import { expect, waitFor, within } from '@soroe/soroe/test';

type Steps = Parameters<NonNullable<StoryObj['play']>>[0];

/** Shows the format panel. On a phone it is closed at first. */
export async function openFormat(canvas: Steps['canvas'], user: Steps['userEvent']): Promise<void> {
  const isShown = (): boolean => canvas.queryByRole('complementary', { name: 'Format' }) !== null;
  const button = await canvas.findByRole('button', { name: 'Format' });
  // Open or closed: an open one is drawn a moment after its button
  await waitFor(() => expect(isShown()).toBe(button.getAttribute('aria-pressed') === 'true'));
  if (!isShown()) await user.click(button);
}

/** Turns the formulas of the page off, and on again. */
export async function turnFormulas({ canvas, canvasElement, userEvent }: Steps): Promise<void> {
  await canvas.findByRole('application', { name: 'Drawing' });
  const formulasOn = () => canvasElement.querySelectorAll('[data-thing] [role="img"]').length;
  await waitFor(() => expect(formulasOn()).toBe(3));
  await openFormat(canvas, userEvent);
  const choice = await canvas.findByRole('checkbox', { name: 'Formulas' });
  await userEvent.click(choice);
  await waitFor(() => expect(formulasOn()).toBe(0));
  await userEvent.click(choice);
  await waitFor(() => expect(formulasOn()).toBe(3));
}

/** Adds a rule, gives it something to look for, and deletes it. */
export async function changeRules({ canvas, userEvent }: Steps): Promise<void> {
  await canvas.findByRole('application', { name: 'Drawing' });
  await openFormat(canvas, userEvent);
  await userEvent.click(await canvas.findByRole('button', { name: 'Edit the rules…' }));
  const window = within(await canvas.findByRole('dialog', { name: 'Style rules' }));
  await expect(window.getByRole('group', { name: 'Rule 1' })).toHaveTextContent('Matches 1');
  await userEvent.click(window.getByRole('button', { name: 'Add a rule' }));
  const rule = await window.findByRole('group', { name: 'Rule 3' });
  await userEvent.type(within(rule).getByRole('textbox', { name: 'Value' }), 'up');
  await waitFor(() => expect(rule).toHaveTextContent('Matches 5'));
  await userEvent.click(window.getByRole('button', { name: 'Delete rule 3' }));
  await waitFor(() => expect(window.queryByRole('group', { name: 'Rule 3' })).toBeNull());
  await userEvent.click(window.getByRole('button', { name: 'Close' }));
}
