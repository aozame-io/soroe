// Interaction tests shared by every framework's stories. They query the DOM through shadow roots
// too (the Lit components render into shadow DOM), so one play function fits all implementations.
import { expect, userEvent, waitFor } from '@soroe/soroe/test';

import { orders, money, type Product } from './data';

type Ctx = {
  canvasElement: HTMLElement;
  args: { confirmLabel?: string; product?: Product } & Record<string, unknown>;
  step: (label: string, fn: () => Promise<void> | void) => Promise<void> | void;
};

function all(root: ParentNode, sel: string, out: HTMLElement[] = []): HTMLElement[] {
  for (const el of root.querySelectorAll<HTMLElement>('*')) {
    if (el.matches(sel)) out.push(el);
    if (el.shadowRoot) all(el.shadowRoot, sel, out);
  }
  return out;
}
const $$ = (root: ParentNode, sel: string) => all(root, sel);
function $(root: ParentNode, sel: string, text?: string): HTMLElement {
  const el = all(root, sel).find((e) => text === undefined || e.textContent.trim() === text);
  if (!el) throw new Error(`no ${sel}${text === undefined ? '' : ` with text "${text}"`}`);
  return el;
}
const found = (root: ParentNode, sel: string, text?: string) => waitFor(() => $(root, sel, text));

export const buttonClicks = async ({ canvasElement, args }: Ctx) => {
  await userEvent.click(await found(canvasElement, 'button'));
  await expect(args['onClick']).toHaveBeenCalledTimes(1);
};

export const fieldTypes = async ({ canvasElement, args }: Ctx) => {
  const input = await found(canvasElement, 'input');
  await userEvent.type(input, 'hello@shop.dev');
  await expect(args['onInput']).toHaveBeenLastCalledWith('hello@shop.dev');
};

export const modalButtons = async ({ canvasElement, args, step }: Ctx) => {
  await step('Cancel closes', async () => {
    await userEvent.click(await found(canvasElement, 'button', 'Cancel'));
    await expect(args['onClose']).toHaveBeenCalledTimes(1);
  });
  await step('Confirm confirms', async () => {
    await userEvent.click(await found(canvasElement, 'button', args.confirmLabel));
    await expect(args['onConfirm']).toHaveBeenCalledTimes(1);
  });
};

export const tabsSwitch = async ({ canvasElement, args }: Ctx) => {
  const tab = await found(canvasElement, '[role="tab"]', 'Inventory');
  await userEvent.click(tab);
  await waitFor(() => expect(tab.getAttribute('aria-selected')).toBe('true'));
  await waitFor(() =>
    expect($(canvasElement, '[role="tabpanel"]').textContent).toContain(
      '3 products are low on stock.',
    ),
  );
  await expect(args['onChange']).toHaveBeenLastCalledWith('inventory');
};

const firstTotal = (root: ParentNode) => $(root, 'tbody tr td.num').textContent.trim();
export const tableSorts = async ({ canvasElement, step }: Ctx) => {
  const totals = orders.map((o) => o.total).toSorted((a, b) => a - b);
  await step('ascending', async () => {
    await userEvent.click(await found(canvasElement, 'th button', 'Total'));
    await waitFor(() => expect(firstTotal(canvasElement)).toBe(money(totals[0] ?? 0)));
  });
  await step('descending', async () => {
    await userEvent.click($(canvasElement, 'th button', 'Total ▲'));
    await waitFor(() => expect(firstTotal(canvasElement)).toBe(money(totals.at(-1) ?? 0)));
  });
};

export const tablePages = async ({ canvasElement }: Ctx) => {
  await found(canvasElement, '[role="status"]', '1–5 of 23');
  await userEvent.click($(canvasElement, 'button', 'Next'));
  await found(canvasElement, '[role="status"]', '6–10 of 23');
  await expect($$(canvasElement, 'tbody tr')).toHaveLength(5);
};

export const loginErrors = async ({ canvasElement, args }: Ctx) => {
  await userEvent.click(await found(canvasElement, 'button[type="submit"]'));
  await found(canvasElement, '.field__error', 'Enter a valid email address');
  await found(canvasElement, '.field__error', 'Password must be at least 8 characters');
  await expect(args['onSubmit']).not.toHaveBeenCalled();
};

export const loginSubmits = async ({ canvasElement, args }: Ctx) => {
  await userEvent.type(await found(canvasElement, 'input[name="email"]'), 'aiko@example.com');
  await userEvent.type($(canvasElement, 'input[name="password"]'), 'correct-horse');
  await userEvent.click($(canvasElement, 'button[type="submit"]'));
  await waitFor(() =>
    expect(args['onSubmit']).toHaveBeenCalledWith({
      email: 'aiko@example.com',
      password: 'correct-horse',
    }),
  );
  await expect($$(canvasElement, '.field__error')).toHaveLength(0);
};

export const productAdds = async ({ canvasElement, args }: Ctx) => {
  await userEvent.click(await found(canvasElement, 'button', 'Add to cart'));
  await expect(args['onAddToCart']).toHaveBeenCalledWith(args.product?.id);
};

export const usersLoad = async ({ canvasElement }: Ctx) => {
  await waitFor(() => expect($$(canvasElement, '.users__item')).toHaveLength(5), { timeout: 3000 });
  await expect($(canvasElement, '.users__email').textContent).toBe('aiko@example.com');
};
export const usersEmptyPlay = async ({ canvasElement }: Ctx) => {
  await found(canvasElement, 'p', 'No users yet');
};
export const usersErrorPlay = async ({ canvasElement }: Ctx) => {
  await found(canvasElement, '[role="alert"]', 'Could not load users (500)');
};

export const dashboardLoads = async ({ canvasElement, step }: Ctx) => {
  await step('stats', async () => {
    await found(canvasElement, '.stat__value', '23');
  });
  await step('team list is fetched', async () => {
    await waitFor(() => expect($$(canvasElement, '.users__item')).toHaveLength(5), {
      timeout: 3000,
    });
  });
  await step('table pages', async () => {
    await userEvent.click($(canvasElement, 'button', 'Next'));
    await found(canvasElement, '[role="status"]', '6–10 of 23');
  });
};
