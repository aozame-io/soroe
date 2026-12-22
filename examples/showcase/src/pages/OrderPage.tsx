import { Link, useLoaderData, useParams, useSearchParams } from 'react-router';

export type OrderData = { coffee: string; bags: number; status: string };

const TABS = ['items', 'delivery'] as const;

/** `/orders/:orderId`: the order comes from the route's loader, the open tab from the URL. */
export function OrderPage() {
  const { orderId } = useParams();
  const order = useLoaderData<OrderData>();
  const [search] = useSearchParams();
  const open = search.get('tab') ?? 'items';
  return (
    <section className="order" aria-label="Order">
      <h2>{`Order ${orderId ?? ''}`}</h2>
      <nav aria-label="Order">
        {TABS.map((tab) => (
          <Link key={tab} to={`?tab=${tab}`} aria-current={open === tab ? 'page' : undefined}>
            {tab === 'items' ? 'Items' : 'Delivery'}
          </Link>
        ))}
      </nav>
      <p>{open === 'items' ? `${String(order.bags)} × ${order.coffee}` : order.status}</p>
    </section>
  );
}
