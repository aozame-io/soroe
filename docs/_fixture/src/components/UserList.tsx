export type User = { id: string; name: string };

export type UserListProps = {
  users: User[];
  /** Shown when the list is empty */
  emptyText?: string;
};

/** A plain list of user names. */
export function UserList({ users, emptyText = 'No users yet' }: UserListProps) {
  if (users.length === 0) return <p>{emptyText}</p>;
  return (
    <ul aria-label="Users">
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
