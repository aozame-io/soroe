import type { Meta, StoryObj } from '@soroe/soroe';
import { linkTo } from '@soroe/soroe/addons/links';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { Form, Link, useLoaderData, useParams } from 'react-router';

function UserPage() {
  const { userId } = useParams();
  const user = useLoaderData<{ name: string }>();
  return (
    <section>
      <h1>
        {user.name} {userId}
      </h1>
      <Link to="?tab=about">About</Link>
      <Form method="post">
        <button type="submit" name="intent" value="save">
          Save
        </button>
      </Form>
      <button type="button" onClick={linkTo('Parts/Card', 'Beta')}>
        Open the card
      </button>
      <button type="button" data-sb-kind="Parts/Card" data-sb-story="Plain">
        Open the plain card
      </button>
    </section>
  );
}

const meta = {
  title: 'Pages/User',
  component: UserPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { userId: '42' } },
      routing: {
        path: '/users/:userId',
        loader: () => ({ name: 'Ada' }),
        action: () => ({ ok: true }),
      },
    }),
  },
} satisfies Meta<typeof UserPage>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
