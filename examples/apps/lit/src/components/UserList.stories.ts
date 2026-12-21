import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import { usersEmpty, usersError, usersLoading, usersOk } from '../../../shared/handlers';
import { usersEmptyPlay, usersErrorPlay, usersLoad } from '../../../shared/plays';
import './UserList';

const meta = {
  title: 'Data/UserList',
  component: 'ui-user-list',
  parameters: { msw: { handlers: usersOk } },
  render: () => html`<ui-user-list></ui-user-list>`,
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Default: Story = { play: usersLoad };
export const Empty: Story = { parameters: { msw: { handlers: usersEmpty } }, play: usersEmptyPlay };
export const ServerError: Story = {
  parameters: { msw: { handlers: usersError } },
  play: usersErrorPlay,
};
export const Loading: Story = { parameters: { msw: { handlers: usersLoading } } };
