import { assert, find, mocked, waitFor, type Meta, type StoryObj } from 'web-catalog';
import { delay, http, HttpResponse } from 'web-catalog/msw';

import { track } from '../lib/analytics';
import { currentUserId } from '../lib/session';
import { ProfileCard } from './ProfileCard';

const profile = { id: '42', name: 'Aoki Sato', role: 'Designer', joinedAt: '2024-04-01T00:00:00Z' };

/**
 * Data comes from `fetch('/api/users/:id')`, answered by `parameters.msw`.
 * `currentUserId()` is automocked (`sb.mock` in the preview file) and `track()` is replaced by
 * `lib/__mocks__/analytics.ts`, so the component code stays untouched.
 */
const meta = {
  title: 'Patterns/ProfileCard',
  component: ProfileCard,
  render: (args, { globals }) => (
    <ProfileCard
      {...args}
      locale={typeof globals['locale'] === 'string' ? globals['locale'] : 'en'}
    />
  ),
  beforeEach: () => {
    mocked(currentUserId).mockReturnValue('42');
  },
  parameters: {
    msw: {
      handlers: {
        user: [
          http.get('/api/users/:id', ({ params }) =>
            HttpResponse.json({ ...profile, id: params['id'] }),
          ),
        ],
      },
    },
  },
} satisfies Meta<typeof ProfileCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Loads the profile and sends a `follow` event (see the Actions panel for the mocked request). */
export const Default: Story = {
  play: async ({ canvasElement, step }) => {
    await step('profile is loaded from the mocked API', async () => {
      await waitFor(() => {
        assert(find(canvasElement, 'h3').textContent === 'Aoki Sato', 'name is shown');
      });
    });
    await step('follow is tracked', () => {
      find(canvasElement, 'button').click();
      assert(mocked(track).mock.calls.length === 1, 'track() called once');
    });
  },
};

export const Loading: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [
          http.get('/api/users/:id', async () => {
            await delay('infinite');
            return HttpResponse.json(profile);
          }),
        ],
      },
    },
  },
};

export const ServerError: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [http.get('/api/users/:id', () => HttpResponse.text('boom', { status: 500 }))],
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      assert(
        find(canvasElement, '[role="alert"]').textContent === 'Request failed: 500',
        'error shown',
      );
    });
  },
};

export const SignedOut: Story = {
  beforeEach: () => {
    mocked(currentUserId).mockReturnValue(undefined);
  },
};

/** Same story in Japanese, whatever the toolbar says. */
export const Japanese: Story = {
  render: (args) => <ProfileCard {...args} locale="ja" />,
};
