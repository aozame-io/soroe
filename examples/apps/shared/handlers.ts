// API mocks for the stories, written with msw and answered by msw-storybook-addon
// (the same setup as in Storybook: `parameters.msw` and `mswLoader()` in the preview).
import { delay, http, HttpResponse } from 'msw';

import { users } from './data';

export const usersOk = [http.get('/api/users', () => HttpResponse.json(users))];
export const usersEmpty = [http.get('/api/users', () => HttpResponse.json([]))];
export const usersError = [http.get('/api/users', () => new HttpResponse(null, { status: 500 }))];
export const usersLoading = [
  http.get('/api/users', async () => {
    await delay('infinite');
    return HttpResponse.json([]);
  }),
];
