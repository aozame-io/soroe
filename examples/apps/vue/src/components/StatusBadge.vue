<script setup lang="ts">
import type { OrderStatus } from '../../../shared/data';

defineProps<{ status: OrderStatus }>();
const LABEL: Record<OrderStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
};
</script>

<template>
  <span :class="['badge', `badge--${status}`]">{{ LABEL[status] }}</span>
</template>
