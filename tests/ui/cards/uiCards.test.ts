/** What is on the cards and the tickets, for the eye and for a screen reader. */
import { afterEach, describe, expect, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { zhHans } = await import('../../../packages/ui/jsx/lib/wordsZhHans');
const { ja } = await import('../../../packages/ui/jsx/lib/wordsJa');
const { cardGroups } = await import('../../../packages/ui/jsx/lib/cardNumber');

afterEach(clear);

describe('the payment card', () => {
  test('the digits stand in the groups of their network, with dots for the missing ones', () => {
    expect(cardGroups('4242 4')).toEqual(['4242', '4•••', '••••', '••••']);
    expect(cardGroups('371449635398431')).toEqual(['3714', '496353', '98431']);
    expect(cardGroups('4000 0000 0000 0000 006')).toHaveLength(5);
    expect(cardGroups(undefined, '4242').at(-1)).toBe('4242');
    // What is typed wins over what was kept
    expect(cardGroups('5', '4242')).toEqual(['5•••', '••••', '••••', '••••']);
  });

  test('of a card that is kept, a screen reader hears only the last four digits', () => {
    draw(ui.PaymentCard, {
      last4: '4242',
      holder: 'Mika Sato',
      expires: '09/29',
      contactless: true,
    });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Payment card');
    const number = one('.soroe-number');
    expect(number.textContent).toStartWith('Number ending in 4242');
    expect(number.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
    expect(all('dd').map((el) => el.textContent)).toEqual(['Mika Sato', '09/29']);
  });

  test.each([
    ['ja', '末尾が 4242 の番号'],
    ['zh-Hans', '尾号为 4242 的卡号'],
  ])('in %s, the last four digits are read in that language', (locale, heard) => {
    const words = { ja, 'zh-Hans': zhHans };
    const children = jsx(ui.PaymentCard, { last4: '4242' });
    draw(ui.UiProvider, { locale, words, children });
    expect(one('.soroe-number').textContent).toStartWith(heard);
  });

  test('one that is being typed shows what is there, and the code on the back', () => {
    draw(ui.PaymentCard, { number: '4242 42', code: '123', issuer: 'Bank', logo: 'Debit' });
    const heard = all('.soroe-number > span:not([aria-hidden])').map((el) => el.textContent);
    expect(heard).toEqual(['4242', '42••']);
    expect(one('.soroe-code').textContent).toBe('Security code123');
    draw(ui.PaymentCard, {});
    expect(one('.soroe-code').textContent).toBe('Security code•••');
  });
});

describe('the member card and the ticket', () => {
  test('a member card has its number and details, and a back only with something on it', () => {
    const member = { organization: 'Gym', holder: 'Mika Sato', number: '7', photo: 'data:,' };
    draw(ui.MemberCard, {
      ...member,
      rank: 'Gold',
      details: [{ label: 'Since', value: '2021' }],
      code: 'CODE',
    });
    expect(all('dt').map((el) => el.textContent)).toEqual(['Member no.', 'Since']);
    expect(one('.is-behind').textContent).toContain('CODE');
    draw(ui.MemberCard, { organization: 'Gym', holder: 'Mika Sato' });
    expect(all('.is-behind')).toHaveLength(0);
    expect(all('dl')).toHaveLength(0);
  });

  test('a used ticket says so in words, not only by its look', () => {
    const ticket = { title: 'Concert', kind: 'Admit one', code: 'CODE', stub: 'A-12' };
    draw(ui.Ticket, { ...ticket, image: 'data:,', children: 'Exit 3' });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Concert');
    expect(one('[role="group"]').textContent).not.toContain('Used');
    draw(ui.Ticket, { ...ticket, used: true });
    expect(one('[role="group"]').textContent).toContain('Used');
    expect(all('.is-behind')).toHaveLength(0);
  });
});
