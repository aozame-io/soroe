/** The row of a setting, and the bar that says something is not saved. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const button = (name: string): HTMLButtonElement => {
  const found = all('button').find((el) => el.textContent === name);
  if (!(found instanceof HTMLButtonElement)) throw new Error(`no button ${name}`);
  return found;
};

describe('the row of a setting', () => {
  test('a control drawn by a function is labelled by the title and described by the description', () => {
    draw(ui.SettingRow, {
      title: 'Weekly summary',
      description: 'One email on Monday.',
      children: (control) => jsx(ui.Switch, { ...control }),
    });
    const input = one('input');
    const label = one('.soroe-row label');
    expect(label.textContent).toBe('Weekly summary');
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.id).not.toBe('');
    const described = input.getAttribute('aria-describedby') ?? '';
    expect(one(`#${described}`).textContent).toBe('One email on Monday.');
  });
  test('takes the id it is given', () => {
    draw(ui.SettingRow, {
      id: 'summary',
      title: 'Weekly summary',
      children: (control) => jsx(ui.Switch, { ...control }),
    });
    expect(one('input').id).toBe('summary');
    expect(one('label').getAttribute('for')).toBe('summary');
  });
  test('without a description the control is described by nothing', () => {
    draw(ui.SettingRow, {
      title: 'Weekly summary',
      children: (control) => jsx(ui.Switch, { ...control }),
    });
    expect(one('input').hasAttribute('aria-describedby')).toBe(false);
    expect(all('.soroe-description')).toEqual([]);
  });
  test('a button names itself: the title is no label then', () => {
    draw(ui.SettingRow, {
      title: 'Password',
      description: 'Changed 3 months ago.',
      children: jsx(ui.Button, { children: 'Change…' }),
    });
    expect(all('.soroe-row label')).toEqual([]);
    expect(one('.soroe-title').textContent).toBe('Password');
    expect(button('Change…').closest('.soroe-control')).not.toBeNull();
  });
  test('a row of text alone has no place for a control, and `below` marks the row', () => {
    draw(ui.SettingRow, { title: 'No passkeys yet', below: true });
    expect(all('.soroe-control')).toEqual([]);
    expect(one('.soroe-row').className).toContain('is-below');
  });
});

describe('the bar for unsaved changes', () => {
  const status = (): string => one('[role="status"]').textContent;

  test('closed, only the place that is read later is on the page', () => {
    draw(ui.UnsavedBar, { open: false, onReset: () => undefined });
    expect(all('button')).toEqual([]);
    expect(status()).toBe('');
  });
  test('open, it says so, is a named group, and its button sends the form', () => {
    draw(ui.UnsavedBar, { open: true, onReset: () => undefined });
    expect(status()).toBe('You have unsaved changes');
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('You have unsaved changes');
    expect(button('Save').type).toBe('submit');
    expect(button('Reset').type).toBe('button');
  });
  test('with `onSave` the button sends nothing by itself, and `form` names another form', () => {
    const onSave = mock(() => undefined);
    const onReset = mock(() => undefined);
    draw(ui.UnsavedBar, { open: true, onSave, onReset, form: 'profile' });
    expect(button('Save').type).toBe('button');
    expect(button('Save').getAttribute('form')).toBe('profile');
    button('Save').click();
    button('Reset').click();
    expect([onSave.mock.calls.length, onReset.mock.calls.length]).toEqual([1, 1]);
  });
  test('while it is saved, a second press saves nothing and nothing can be put back', () => {
    const onSave = mock(() => undefined);
    draw(ui.UnsavedBar, { open: true, busy: true, onSave, onReset: () => undefined });
    button('Save').click();
    expect(onSave).not.toHaveBeenCalled();
    expect(button('Save').getAttribute('aria-busy')).toBe('true');
    expect(button('Save').disabled).toBe(false);
    expect(button('Reset').disabled).toBe(true);
  });
  test('a failure is an alert in place of the text, and is not said twice', () => {
    draw(ui.UnsavedBar, { open: true, error: 'Could not save.', onReset: () => undefined });
    expect(one('[role="alert"]').textContent).toBe('Could not save.');
    expect(status()).toBe('');
    expect(one('[role="group"]').className).toContain('is-failed');
  });
  test('its own words, and those of its buttons', () => {
    draw(ui.UnsavedBar, {
      open: true,
      children: '2 fields changed',
      saveLabel: 'Save the profile',
      resetLabel: 'Discard',
      onReset: () => undefined,
    });
    expect(status()).toBe('2 fields changed');
    expect(all('button').map((el) => el.textContent)).toEqual(['Discard', 'Save the profile']);
  });
  test('when it goes while the focus is in it, the focus goes back to where it came from', async () => {
    const field = document.createElement('input');
    document.body.append(field);
    const props = { onReset: () => undefined };
    draw(ui.UnsavedBar, { ...props, open: true });
    await flush();
    field.focus();
    const save = button('Save');
    save.focus();
    // What a browser says when the focus moves: the test DOM does not always say where it came from
    save.dispatchEvent(new FocusEvent('focus', { relatedTarget: field }));
    draw(ui.UnsavedBar, { ...props, open: false });
    // The effect that gives the focus back can come as late as the frame that Preact waits for
    await flush(150);
    expect(document.activeElement).toBe(field);
    field.remove();
  });
  test('when the focus has left it before it goes, the focus stays where it is', async () => {
    const field = document.createElement('input');
    const other = document.createElement('input');
    document.body.append(field, other);
    const props = { onReset: () => undefined };
    draw(ui.UnsavedBar, { ...props, open: true });
    await flush();
    const save = button('Save');
    save.focus();
    save.dispatchEvent(new FocusEvent('focus', { relatedTarget: field }));
    save.dispatchEvent(new FocusEvent('blur', { relatedTarget: other }));
    other.focus();
    draw(ui.UnsavedBar, { ...props, open: false });
    await flush(150);
    expect(document.activeElement).toBe(other);
    field.remove();
    other.remove();
  });
  test('when it goes while the focus is elsewhere, the focus stays there', async () => {
    const field = document.createElement('input');
    const other = document.createElement('input');
    document.body.append(field, other);
    const props = { onReset: () => undefined };
    draw(ui.UnsavedBar, { ...props, open: true });
    const save = button('Save');
    save.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: field }));
    save.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: other }));
    other.focus();
    draw(ui.UnsavedBar, { ...props, open: false });
    await flush();
    expect(document.activeElement).toBe(other);
    field.remove();
    other.remove();
  });
});
