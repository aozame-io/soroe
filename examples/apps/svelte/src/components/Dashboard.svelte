<script lang="ts">
  import { stats, type Order } from '../../../shared/data';
  import OrdersTable from './OrdersTable.svelte';
  import UserList from './UserList.svelte';

  let {
    storeName,
    orders,
    current = 'dashboard',
  }: {
    storeName: string;
    orders: Order[];
    current?: 'dashboard' | 'orders' | 'products';
  } = $props();
  const NAV = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'orders', label: 'Orders' },
    { id: 'products', label: 'Products' },
  ];
  const s = $derived(stats(orders));
</script>

<div class="shell">
  <header class="shell__header">
    <span class="shell__brand">{storeName}</span>
    <nav class="shell__nav" aria-label="Main">
      {#each NAV as n (n.id)}<a href="#{n.id}" aria-current={n.id === current ? 'page' : undefined}
          >{n.label}</a
        >{/each}
    </nav>
  </header>
  <main class="shell__main">
    <section class="stats" aria-label="Summary">
      <div class="stat">
        <div class="stat__label">Revenue</div>
        <div class="stat__value">{s.revenue}</div>
      </div>
      <div class="stat">
        <div class="stat__label">Orders</div>
        <div class="stat__value">{s.orders}</div>
      </div>
      <div class="stat">
        <div class="stat__label">Customers</div>
        <div class="stat__value">{s.customers}</div>
      </div>
    </section>
    <div class="columns">
      <section aria-label="Recent orders">
        <h2>Recent orders</h2>
        <OrdersTable rows={orders} />
      </section>
      <section aria-label="Team">
        <h2>Team</h2>
        <UserList />
      </section>
    </div>
  </main>
</div>
