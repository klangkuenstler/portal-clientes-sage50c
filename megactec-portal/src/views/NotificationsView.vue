<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDemoStore } from '@/stores/demo'
import { useNotificationsStore } from '@/stores/notifications'
import { useResource } from '@/composables/useResource'
import type { PortalNotification } from '@/types/notification'
import { unreadCountText } from '@/utils/notification'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ResourceState from '@/components/ui/ResourceState.vue'
import EmailNotificationStatus from '@/components/notifications/EmailNotificationStatus.vue'
import NotificationList from '@/components/notifications/NotificationList.vue'

const demo = useDemoStore()
const store = useNotificationsStore()
const { data, status, refresh } = useResource(() => store.list(), [() => demo.scenario])
// Requests to mark as read that are still running; several can overlap.
const marking = ref(0)
const markFailed = ref(false)
const unread = computed(() => data.value?.items.filter((item) => item.readAt === null) ?? [])

// Marks only what the customer has on screen, never `{ all: true }`: a notification created
// after the list was loaded stays unread until it has been shown.
async function markRead(notifications: PortalNotification[], reportFailure = true) {
  const ids = notifications.filter((item) => item.readAt === null).map((item) => item.id)
  if (ids.length === 0) return
  marking.value++
  markFailed.value = false
  try {
    await store.markRead(ids)
    // Flag the items in whatever list is on screen now; the next load brings the real `readAt`.
    const current = data.value
    if (current) {
      const marked = new Set(ids)
      const readAt = new Date().toISOString()
      data.value = {
        ...current,
        items: current.items.map((item) =>
          item.readAt === null && marked.has(item.id) ? { ...item, readAt } : item,
        ),
      }
    }
  } catch {
    if (reportFailure) markFailed.value = true
  } finally {
    marking.value--
  }
}
</script>

<template>
  <PageHeader
    eyebrow="O seu acompanhamento"
    title="Notificações"
    description="Avisos criados quando o estado de uma das suas reparações muda."
  >
    <button
      class="button-secondary"
      :disabled="status === 'loading' || marking > 0"
      @click="refresh"
    >
      <AppIcon name="refresh" :size="16" />Atualizar
    </button>
  </PageHeader>

  <div class="space-y-6">
    <EmailNotificationStatus />

    <section aria-labelledby="notification-list-title">
      <h2 id="notification-list-title" class="mb-4 text-lg font-semibold text-ink">
        Alterações de estado
      </h2>
      <ResourceState
        :status="status"
        :empty="data?.items.length === 0"
        loading-title="A carregar notificações…"
        empty-title="Ainda não tem notificações"
        empty-description="Quando o estado de uma das suas reparações mudar, o aviso aparece aqui."
        empty-icon="bell"
        unavailable-description="Não é possível consultar as notificações neste momento. Tente novamente mais tarde."
        @retry="refresh"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted" role="status">
            {{
              unread.length > 0 ? unreadCountText(unread.length) : 'Não tem notificações por ler'
            }}
          </p>
          <button
            v-if="unread.length > 0"
            type="button"
            class="text-sm font-medium text-brand-ink underline underline-offset-4 disabled:cursor-wait disabled:opacity-60"
            :disabled="marking > 0"
            @click="markRead(unread)"
          >
            Marcar todas como lidas
          </button>
        </div>
        <p v-if="markFailed" class="mb-4 text-sm text-red-800" role="alert">
          Não foi possível marcar como lida. Tente novamente dentro de momentos.
        </p>
        <NotificationList
          :notifications="data?.items ?? []"
          :busy="marking > 0"
          @open="markRead([$event], false)"
          @read="markRead([$event])"
        />
        <p class="mt-5 flex items-start gap-2 text-xs leading-5 text-muted">
          <AppIcon name="info" :size="15" class="mt-0.5" />Notificações de demonstração, criadas a
          partir das reparações de exemplo. Não há ligação ao Sage 50c nem deteção de alterações em
          tempo real.
        </p>
      </ResourceState>
    </section>
  </div>
</template>
