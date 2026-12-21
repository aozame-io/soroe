<script setup lang="ts">
import { ref } from 'vue';

import { validateLogin } from '../../../shared/data';
import Button from './Button.vue';
import TextField from './TextField.vue';

withDefaults(defineProps<{ error?: string; submitting?: boolean }>(), { submitting: false });
const emit = defineEmits<{ submit: [value: { email: string; password: string }] }>();
const errors = ref<{ email?: string; password?: string }>({});
function submit(e: Event) {
  const data = new FormData(e.currentTarget as HTMLFormElement);
  const email = String(data.get('email') ?? '');
  const password = String(data.get('password') ?? '');
  errors.value = validateLogin(email, password);
  if (!errors.value.email && !errors.value.password) emit('submit', { email, password });
}
</script>

<template>
  <form class="login" novalidate @submit.prevent="submit">
    <h1 class="login__title">Sign in</h1>
    <div v-if="error" class="alert" role="alert">{{ error }}</div>
    <TextField
      label="Email"
      name="email"
      type="email"
      placeholder="you@shop.dev"
      :error="errors.email"
    />
    <TextField label="Password" name="password" type="password" :error="errors.password" />
    <Button type="submit" label="Sign in" variant="primary" :loading="submitting" />
  </form>
</template>
