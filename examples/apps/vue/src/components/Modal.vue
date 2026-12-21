<script setup lang="ts">
import { useId } from 'vue';

import Button from './Button.vue';

withDefaults(
  defineProps<{ title: string; body: string; confirmLabel?: string; destructive?: boolean }>(),
  { confirmLabel: 'Confirm', destructive: false },
);
const emit = defineEmits<{ confirm: []; close: [] }>();
const id = useId();
</script>

<template>
  <div class="modal-backdrop">
    <div class="modal" role="dialog" aria-modal="true" :aria-labelledby="id">
      <h2 :id="id" class="modal__title">{{ title }}</h2>
      <p>{{ body }}</p>
      <div class="modal__footer">
        <Button label="Cancel" @click="emit('close')" />
        <Button
          :label="confirmLabel"
          :variant="destructive ? 'danger' : 'primary'"
          @click="emit('confirm')"
        />
      </div>
    </div>
  </div>
</template>
