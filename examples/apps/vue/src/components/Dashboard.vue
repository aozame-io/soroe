<script setup lang="ts">
import { computed } from 'vue';

import { stats, type Order } from '../../../shared/data';
import OrdersTable from './OrdersTable.vue';
import UserList from './UserList.vue';

const props = withDefaults(
  defineProps<{
    storeName: string;
    orders: Order[];
    current?: 'dashboard' | 'orders' | 'products';
  }>(),
  { current: 'dashboard' },
);
const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products' },
];
const s = computed(() => stats(props.orders));
</script>

<template>
  <div class="shell">
    <header class="shell__header">
      <span class="shell__brand">{{ storeName }}</span>
      <nav class="shell__nav" aria-label="Main">
        <a
          v-for="n in NAV"
          :key="n.id"
          :href="`#${n.id}`"
          :aria-current="n.id === current ? 'page' : undefined"
          >{{ n.label }}</a
        >
      </nav>
    </header>
    <main class="shell__main">
      <section class="stats" aria-label="Summary">
        <div class="stat">
          <div class="stat__label">Revenue</div>
          <div class="stat__value">{{ s.revenue }}</div>
        </div>
        <div class="stat">
          <div class="stat__label">Orders</div>
          <div class="stat__value">{{ s.orders }}</div>
        </div>
        <div class="stat">
          <div class="stat__label">Customers</div>
          <div class="stat__value">{{ s.customers }}</div>
        </div>
      </section>
      <div class="columns">
        <section aria-label="Recent orders">
          <h2>Recent orders</h2>
          <OrdersTable :rows="orders" />
        </section>
        <section aria-label="Team">
          <h2>Team</h2>
          <UserList />
        </section>
      </div>
    </main>
  </div>
</template>
