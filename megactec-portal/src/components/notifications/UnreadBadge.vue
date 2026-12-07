<script setup lang="ts">
import { unreadCountText } from '@/utils/notification'

defineProps<{ count: number }>()
</script>

<template>
  <span
    class="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-ink"
  >
    <span aria-hidden="true">{{ count > 99 ? '99+' : count }}</span>
    <span class="sr-only">({{ unreadCountText(count) }})</span>
  </span>
</template>
