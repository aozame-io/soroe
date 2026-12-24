import type { GuideStep } from '@soroe/ui/preact';

/** How to send an expense: press what opens the form, fill it in, and send it. */
export const EXPENSE_GUIDE: readonly GuideStep[] = [
  {
    title: 'Send your first expense',
    text: 'It takes a minute. You do it yourself, and this card says what comes next.',
  },
  {
    target: '#new-expense',
    title: 'Start a new expense',
    text: 'Press this button.',
    action: 'press',
  },
  {
    target: '#expense-amount',
    title: 'How much was it?',
    text: 'The amount with tax, as it is on the receipt.',
    action: 'fill',
  },
  {
    target: '#expense-kind',
    title: 'What was it for?',
    text: 'The team that pays goes by this.',
    action: 'fill',
  },
  {
    target: '#send-expense',
    title: 'Send it',
    text: 'Your manager gets it at once.',
    action: 'press',
    side: 'above',
  },
  { target: '#expenses', title: 'That was all', text: 'Here you see how far it is.' },
];
