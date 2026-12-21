/** The page of the current story (`parameters.sveltekit.page`), shared by `$app/state` and `$app/stores`. */
import { isRecord } from '../../../guards';
import { frameworkParameters, recordParam, stringParam } from '../../shared';

export type Page = {
  url: URL;
  params: Record<string, string>;
  route: { id: string | null };
  status: number;
  error: { message: string } | null;
  data: Record<string, unknown>;
  form: unknown;
  state: Record<string, unknown>;
};

export function pageFromParameters(): Page {
  const page = recordParam(frameworkParameters('sveltekit'), 'page');
  const url = stringParam(page, 'url') ?? '/';
  const { error } = page;
  return {
    url: new URL(url, 'http://localhost'),
    params: Object.fromEntries(
      Object.entries(recordParam(page, 'params')).map(([k, v]) => [k, String(v)]),
    ),
    route: { id: stringParam(recordParam(page, 'route'), 'id') ?? null },
    status: typeof page['status'] === 'number' ? page['status'] : 200,
    error:
      isRecord(error) && typeof error['message'] === 'string'
        ? { message: error['message'] }
        : null,
    data: recordParam(page, 'data'),
    form: page['form'] ?? null,
    state: recordParam(page, 'state'),
  };
}

export type Navigation = { from: unknown; to: unknown; type: string } | null;

export function navigatingFromParameters(): Navigation {
  const nav = frameworkParameters('sveltekit')['navigating'];
  return isRecord(nav)
    ? { from: nav['from'] ?? null, to: nav['to'] ?? null, type: stringParam(nav, 'type') ?? 'link' }
    : null;
}

export function updatedFromParameters(): boolean {
  return frameworkParameters('sveltekit')['updated'] === true;
}
