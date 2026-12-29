/** The first letters of a name, in place of a picture. */
export function Initials({ name }: { name: string }) {
  return (
    <span className="initials" aria-hidden="true">
      {name.replaceAll(/(?<=\p{L})\p{L}+|\s/gu, '')}
    </span>
  );
}
