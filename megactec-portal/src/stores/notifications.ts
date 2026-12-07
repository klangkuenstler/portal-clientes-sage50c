import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { getNotificationService } from '@/services'
import { MAX_READ_IDS } from '@/services/notifications'
import type { NotificationList } from '@/types/notification'
import { useAuthStore } from './auth'
import { useDemoStore } from './demo'

// Holds only the unread count shown in the portal menu. The notifications themselves stay in
// the page that lists them, so nothing from one account is kept after it signs out.
export const useNotificationsStore = defineStore('notifications', () => {
  const auth = useAuthStore()
  const demo = useDemoStore()
  // null: not known (not loaded yet, or the request failed). The menu then shows no counter.
  const unreadCount = ref<number | null>(null)
  // Only the newest request may set the counter, whichever endpoint it came from.
  let requestId = 0
  // Changes on every reset, so work started for one account stops when the account changes.
  let generation = 0

  const service = () => getNotificationService(demo.scenario)

  async function refreshUnreadCount() {
    const currentRequest = ++requestId
    try {
      const count = await service().unreadCount()
      if (currentRequest === requestId) unreadCount.value = count
    } catch {
      // The counter is secondary: its failure is not reported, the page shows its own error.
      if (currentRequest === requestId) unreadCount.value = null
    }
  }

  async function list(): Promise<NotificationList> {
    const currentRequest = ++requestId
    try {
      const result = await service().list()
      if (currentRequest === requestId) unreadCount.value = result.unreadCount
      return result
    } catch (error) {
      // This request replaced any count request that was running; ask for the count again
      // so a failed list does not leave the menu without one.
      if (currentRequest === requestId) void refreshUnreadCount()
      throw error
    }
  }

  // Marks the given notifications as read, in requests of at most MAX_READ_IDS.
  async function markRead(ids: string[]): Promise<number> {
    const startedIn = generation
    let updated = 0
    try {
      for (let start = 0; start < ids.length && startedIn === generation; start += MAX_READ_IDS) {
        updated += await service().markRead({ ids: ids.slice(start, start + MAX_READ_IDS) })
      }
    } finally {
      // Also after a failure: an earlier request may have marked some of them.
      if (startedIn === generation) await refreshUnreadCount()
    }
    return updated
  }

  function reset() {
    generation++
    requestId++
    unreadCount.value = null
  }

  // A counter never survives a change of account, whichever component is on screen.
  watch(() => auth.user?.id, reset)

  return { unreadCount, refreshUnreadCount, list, markRead, reset }
})
