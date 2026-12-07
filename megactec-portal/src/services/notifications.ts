import type { MarkNotificationsReadTarget, NotificationList } from '@/types/notification'

// Endpoints in docs/AGENTS/API_CONTRACT.md §6. Failures are reported as `ServiceError`
// (services/repairs.ts), with the mapping in §1.2.
export interface NotificationService {
  // GET /api/notifications
  list(): Promise<NotificationList>
  // GET /api/notifications/unread-count
  unreadCount(): Promise<number>
  // POST /api/notifications/read; resolves to the number of notifications updated.
  // Unknown or foreign IDs are ignored by the backend, never reported.
  markRead(target: MarkNotificationsReadTarget): Promise<number>
}

// The contract accepts at most 100 IDs per request.
export const MAX_READ_IDS = 100
