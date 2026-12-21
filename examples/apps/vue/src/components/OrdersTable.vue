<script setup lang="ts">
import { computed, ref } from 'vue';

import { money, sortOrders, type Order, type SortKey } from '../../../shared/data';
import Button from './Button.vue';
import StatusBadge from './StatusBadge.vue';

const props = withDefaults(defineProps<{ rows: Order[]; pageSize?: number }>(), { pageSize: 5 });
const COLUMNS: { key: SortKey; label: string; num?: boolean }[] = [
  { key: 'customer', label: 'Customer' },
  { key: 'date', label: 'Date' },
  { key: 'total', label: 'Total', num: true },
];
const sort = ref<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
const page = ref(0);
const sorted = computed(() =>
  sort.value ? sortOrders(props.rows, sort.value.key, sort.value.dir) : props.rows,
);
const pages = computed(() => Math.ceil(sorted.value.length / props.pageSize));
const visible = computed(() =>
  sorted.value.slice(page.value * props.pageSize, page.value * props.pageSize + props.pageSize),
);
const status = computed(
  () =>
    `${page.value * props.pageSize + 1}–${Math.min((page.value + 1) * props.pageSize, sorted.value.length)} of ${sorted.value.length}`,
);
function toggle(key: SortKey) {
  sort.value =
    sort.value?.key === key
      ? { key, dir: sort.value.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: 'asc' };
  page.value = 0;
}
const ariaSort = (key: SortKey) =>
  sort.value?.key === key ? (sort.value.dir === 'asc' ? 'ascending' : 'descending') : undefined;
const arrow = (key: SortKey) =>
  sort.value?.key === key ? (sort.value.dir === 'asc' ? ' ▲' : ' ▼') : '';
</script>

<template>
  <p v-if="rows.length === 0" class="table__empty">No orders yet</p>
  <div v-else>
    <table class="table">
      <thead>
        <tr>
          <th>Order</th>
          <th
            v-for="c in COLUMNS"
            :key="c.key"
            :class="c.num ? 'num' : undefined"
            :aria-sort="ariaSort(c.key)"
          >
            <button type="button" @click="toggle(c.key)">{{ c.label + arrow(c.key) }}</button>
          </th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="o in visible" :key="o.id">
          <td>{{ o.id }}</td>
          <td>{{ o.customer }}</td>
          <td>{{ o.date }}</td>
          <td class="num">{{ money(o.total) }}</td>
          <td><StatusBadge :status="o.status" /></td>
        </tr>
      </tbody>
    </table>
    <div class="table__footer">
      <span role="status">{{ status }}</span>
      <Button label="Previous" size="sm" :disabled="page === 0" @click="page--" />
      <Button label="Next" size="sm" :disabled="page >= pages - 1" @click="page++" />
    </div>
  </div>
</template>
