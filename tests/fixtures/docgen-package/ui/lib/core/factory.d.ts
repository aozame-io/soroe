export type Factory<Payload extends { props: any; ref: any }> = React.NamedExoticComponent<
  Payload['props'] &
    React.RefAttributes<Payload['ref']> & {
      component?: any;
      renderRoot?: (props: Record<string, any>) => React.ReactNode;
    }
> & {
  extend: (c: Payload) => Payload;
};
export type PolymorphicProps<C, Props = {}> = C extends React.ElementType
  ? Props & {
      component?: C;
    }
  : Props & {
      component: React.ElementType;
    };
