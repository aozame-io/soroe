<script lang="ts">
  import type { OrderStatus } from '../../../shared/data';

  let { status }: { status: OrderStatus } = $props();
  const LABEL: Record<OrderStatus, string> = {
    paid: 'Paid',
    pending: 'Pending',
    refunded: 'Refunded',
  };
</script>

<span class="badge badge--{status}">{LABEL[status]}</span>
