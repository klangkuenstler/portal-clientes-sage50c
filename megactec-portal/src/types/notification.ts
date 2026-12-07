import type { RepairStatus } from './repair'

// Portal-facing contract, as defined in docs/AGENTS/API_CONTRACT.md §6.
// Notifications are portal-owned and exist only when the status of a repair changes.
export type PortalNotificationType = 'repair-status-changed'

export interface PortalNotification {
  id: string
  type: PortalNotificationType
  // Opaque repair ID; opening the repair re-checks ownership on the backend.
  repairId: string
  // Snapshots taken when the notification was created. There is no free text and no Sage text:
  // the visible sentence is composed in the frontend (utils/notification.ts).
  repairDisplayNumber: string
  status: RepairStatus
  // Status event time if known, else detection time.
  occurredAt: string | null
  createdAt: string
  readAt: string | null
}

// `GET /api/notifications` without the cursor: the adapter follows `nextCursor` itself.
export interface NotificationList {
  // Newest first (`createdAt` descending).
  items: PortalNotification[]
  unreadCount: number
}

// Body of `POST /api/notifications/read`.
export type MarkNotificationsReadTarget = { ids: string[] } | { all: true }
