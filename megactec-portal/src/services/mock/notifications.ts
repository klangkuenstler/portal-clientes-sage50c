import { MAX_READ_IDS, type NotificationService } from '@/services/notifications'
import { ServiceError } from '@/services/repairs'
import type { PortalNotification } from '@/types/notification'
import { demoNotifications } from './fixtures'
import type { DemoScenario } from './repairs'

// Read state of the demo, kept in memory only: it is lost on reload and is shared by every
// demo account in the same tab. The real read state lives in portal storage, per account.
export interface DemoNotificationState {
  readAt: Map<string, string>
}

export function createDemoNotificationState(): DemoNotificationState {
  return { readAt: new Map() }
}

const sharedState = createDemoNotificationState()

// For tests only: the shared state outlives a single test.
export function resetDemoNotificationState(): void {
  sharedState.readAt.clear()
}

export function createMockNotificationService(
  scenario: DemoScenario,
  delayMs = 350,
  state: DemoNotificationState = sharedState,
): NotificationService {
  async function records(): Promise<PortalNotification[]> {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    if (scenario === 'error' || scenario === 'unauthorised' || scenario === 'unavailable') {
      throw new ServiceError(scenario)
    }
    if (scenario === 'empty') return []
    return structuredClone(demoNotifications)
      .map((item) => ({ ...item, readAt: item.readAt ?? state.readAt.get(item.id) ?? null }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  const countUnread = (items: PortalNotification[]) =>
    items.filter((item) => item.readAt === null).length

  return {
    async list() {
      const items = await records()
      return { items, unreadCount: countUnread(items) }
    },
    async unreadCount() {
      return countUnread(await records())
    },
    async markRead(target) {
      if (!('all' in target) && target.ids.length > MAX_READ_IDS) throw new ServiceError('error')
      const items = await records()
      // Unknown IDs and notifications already read are ignored, as in the contract.
      const wanted = 'all' in target ? null : new Set(target.ids)
      const unread = items.filter(
        (item) => item.readAt === null && (wanted === null || wanted.has(item.id)),
      )
      const now = new Date().toISOString()
      for (const item of unread) state.readAt.set(item.id, now)
      return unread.length
    },
  }
}
