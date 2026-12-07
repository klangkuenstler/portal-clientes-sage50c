<script setup lang="ts">
import type { PortalNotification } from '@/types/notification'
import { formatDate } from '@/utils/format'
import { notificationText } from '@/utils/notification'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusBadge from '@/components/repairs/StatusBadge.vue'

defineProps<{ notifications: PortalNotification[]; busy?: boolean }>()
defineEmits<{
  open: [notification: PortalNotification]
  read: [notification: PortalNotification]
}>()
</script>

<template>
  <ul class="panel divide-y divide-line overflow-hidden">
    <li
      v-for="notification in notifications"
      :key="notification.id"
      class="flex flex-col sm:flex-row sm:items-center"
      :class="{ 'bg-orange-50/40': notification.readAt === null }"
    >
      <RouterLink
        :to="{ name: 'repair-detail', params: { id: notification.repairId } }"
        class="group flex min-w-0 flex-1 items-start gap-3.5 px-5 py-5 transition-colors hover:bg-surface-muted/70 focus-visible:-outline-offset-4 lg:px-6"
        @click="$emit('open', notification)"
      >
        <span class="rounded-xl bg-surface-muted p-3 text-muted">
          <AppIcon name="bell" :size="21" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              class="text-ink group-hover:text-brand-ink"
              :class="notification.readAt === null ? 'font-semibold' : 'font-medium'"
              >{{ notificationText(notification) }}</span
            >
            <span
              v-if="notification.readAt === null"
              class="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-ink"
              >Por ler</span
            >
          </span>
          <span class="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            Novo estado: <StatusBadge :status="notification.status" />
          </span>
          <span class="mt-2 block text-xs text-muted">
            {{ formatDate(notification.occurredAt ?? notification.createdAt, true) }}
            <span aria-hidden="true">·</span> Ver reparação
          </span>
        </span>
        <AppIcon
          name="chevron"
          :size="18"
          class="mt-1 text-muted transition-transform group-hover:translate-x-0.5"
        />
      </RouterLink>
      <button
        v-if="notification.readAt === null"
        type="button"
        class="button-secondary mx-5 mb-5 px-3 py-2 text-xs sm:mb-0 sm:ml-0 lg:mr-6"
        :disabled="busy"
        @click="$emit('read', notification)"
      >
        <AppIcon name="check" :size="15" />Marcar como lida<span class="sr-only"
          >: {{ notificationText(notification) }}</span
        >
      </button>
    </li>
  </ul>
</template>
