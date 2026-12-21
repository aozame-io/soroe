/**
 * `$app/forms`: `use:enhance` stops the real submit and logs it (Actions panel); the
 * submit callback still runs, with a `result` from `parameters.sveltekit.formResult`
 * (default `{ type: 'success', status: 200 }`).
 */
import { action, frameworkParameters, recordParam } from '../../shared';

type ActionResult = { type: string; status?: number; data?: unknown; location?: string };
type SubmitInput = {
  formElement: HTMLFormElement;
  formData: FormData;
  action: URL;
  cancel: () => void;
};
type After = (opts: {
  result: ActionResult;
  update: () => Promise<void>;
  formElement: HTMLFormElement;
}) => unknown;
type Submit = (input: SubmitInput) => After | undefined | Promise<After | undefined>;

const logSubmit = action<[action: string, data: Record<string, string>]>('sveltekit.enhance');
export const applyAction = action('sveltekit.applyAction', (_result: ActionResult) =>
  Promise.resolve(),
);

export function deserialize(text: string): ActionResult {
  const parsed: unknown = JSON.parse(text);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- SvelteKit の deserialize と同じく、応答の形はサーバーとの約束
  return parsed as ActionResult;
}

function result(): ActionResult {
  const r = recordParam(frameworkParameters('sveltekit'), 'formResult');
  return typeof r['type'] === 'string'
    ? { ...r, type: r['type'] }
    : { type: 'success', status: 200 };
}

export function enhance(form: HTMLFormElement, submit?: Submit): { destroy: () => void } {
  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const formData = new FormData(form, e.submitter);
    const state = { cancelled: false };
    const target = new URL(form.action, globalThis.location.href);
    const after = await submit?.({
      formElement: form,
      formData,
      action: target,
      cancel: () => {
        state.cancelled = true;
      },
    });
    if (state.cancelled) return;
    logSubmit(
      target.search === '' ? 'default' : target.search,
      Object.fromEntries([...formData].map(([k, v]) => [k, typeof v === 'string' ? v : v.name])),
    );
    await after?.({ result: result(), update: () => Promise.resolve(), formElement: form });
  };
  const listener = (e: SubmitEvent) => {
    void onSubmit(e);
  };
  form.addEventListener('submit', listener);
  return {
    destroy: () => {
      form.removeEventListener('submit', listener);
    },
  };
}
