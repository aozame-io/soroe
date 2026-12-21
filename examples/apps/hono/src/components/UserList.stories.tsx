import type { Meta, StoryObj } from '@soroe/soroe';

import { usersEmpty, usersError, usersLoading, usersOk } from '../../../shared/handlers';
import { usersEmptyPlay, usersErrorPlay, usersLoad } from '../../../shared/plays';
import { UserList } from './UserList';

const meta = {
  title: 'Data/UserList',
  component: UserList,
  parameters: { msw: { handlers: usersOk } },
} satisfies Meta<typeof UserList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { play: usersLoad };
export const Empty: Story = { parameters: { msw: { handlers: usersEmpty } }, play: usersEmptyPlay };
export const ServerError: Story = {
  parameters: { msw: { handlers: usersError } },
  play: usersErrorPlay,
};
export const Loading: Story = { parameters: { msw: { handlers: usersLoading } } };
