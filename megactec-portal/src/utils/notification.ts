import type { PortalNotification } from '@/types/notification'

// The sentence shown for a notification, composed from its type and the repair number.
// The new status is shown next to it with the status badge, from `status.label`.
// Nothing here comes from Sage as free text (API_CONTRACT.md §6).
export function notificationText(notification: PortalNotification): string {
  switch (notification.type) {
    case 'repair-status-changed':
      return `A reparação ${notification.repairDisplayNumber} mudou de estado`
    default:
      // A type added to the API before this page knows it.
      return `Atualização da reparação ${(notification as PortalNotification).repairDisplayNumber}`
  }
}

export function unreadCountText(count: number): string {
  return count === 1 ? '1 notificação por ler' : `${count} notificações por ler`
}
