<script lang="ts">
  import { money, sortOrders, type Order, type SortKey } from '../../../shared/data';
  import Button from './Button.svelte';
  import StatusBadge from './StatusBadge.svelte';

  let { rows, pageSize = 5 }: { rows: Order[]; pageSize?: number } = $props();
  const COLUMNS: { key: SortKey; label: string; num?: boolean }[] = [
    { key: 'customer', label: 'Customer' },
    { key: 'date', label: 'Date' },
    { key: 'total', label: 'Total', num: true },
  ];
  let sort = $state<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
  let page = $state(0);
  const sorted = $derived(sort ? sortOrders(rows, sort.key, sort.dir) : rows);
  const pages = $derived(Math.ceil(sorted.length / pageSize));
  const visible = $derived(sorted.slice(page * pageSize, page * pageSize + pageSize));
  function toggle(key: SortKey) {
    sort =
      sort?.key === key ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };
    page = 0;
  }
  const ariaSort = (key: SortKey) =>
    sort?.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined;
  const arrow = (key: SortKey) => (sort?.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '');
</script>

{#if rows.length === 0}
  <p class="table__empty">No orders yet</p>
{:else}
  <div>
    <table class="table">
      <thead>
        <tr>
          <th>Order</th>
          {#each COLUMNS as c (c.key)}
            <th class={c.num ? 'num' : undefined} aria-sort={ariaSort(c.key)}
              ><button type="button" onclick={() => toggle(c.key)}>{c.label + arrow(c.key)}</button
              ></th
            >
          {/each}
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each visible as o (o.id)}
          <tr>
            <td>{o.id}</td>
            <td>{o.customer}</td>
            <td>{o.date}</td>
            <td class="num">{money(o.total)}</td>
            <td><StatusBadge status={o.status} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
    <div class="table__footer">
      <span role="status"
        >{`${page * pageSize + 1}–${Math.min((page + 1) * pageSize, sorted.length)} of ${sorted.length}`}</span
      >
      <Button label="Previous" size="sm" disabled={page === 0} onClick={() => (page -= 1)} />
      <Button label="Next" size="sm" disabled={page >= pages - 1} onClick={() => (page += 1)} />
    </div>
  </div>
{/if}
