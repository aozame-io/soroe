// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import { unknown } from '#vendor/valibot.js';

import { readJson } from '../../../../shared/model/read';
import { getFormDataSummary } from './getFormDataSummary';

/** The body of a request, as the React Router panel shows it. */
export async function getHumanReadableBody(request: Request): Promise<unknown> {
  const requestClone = request.clone();
  const contentType = requestClone.headers.get('content-type') ?? '';

  if (contentType.startsWith('text')) return requestClone.text();
  if (contentType.startsWith('application/json')) {
    const body = await requestClone.text();
    // The panel draws any value. A body that only says it is JSON is shown as it was sent
    const value = readJson(unknown(), body);
    return value === undefined ? body : value;
  }
  if (
    contentType.startsWith('multipart/form-data') ||
    contentType.startsWith('application/x-www-form-urlencoded')
  ) {
    return getFormDataSummary(await requestClone.formData());
  }
  return undefined;
}
