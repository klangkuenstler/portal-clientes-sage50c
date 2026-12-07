import { describe, expect, it } from 'vitest'
import { demoRepairs } from '@/services/mock/fixtures'
import {
  createDemoNotificationState,
  createMockNotificationService,
} from '@/services/mock/notifications'
import type { DemoScenario } from '@/services/mock/repairs'

const service = (scenario: DemoScenario = 'normal') =>
  createMockNotificationService(scenario, 0, createDemoNotificationState())

// The Sage StatusIDs of the statuses the demo notifies; none may reach the pages (API_CONTRACT.md §7).
const SAGE_STATUS_IDS = ['A RECEBER', '02 TECNICO MARCADA', '04 AGUARDA MATERIAL', '08 OFICINA']

describe('demo notification data', () => {
  it('lists the newest first, with the unread count', async () => {
    const { items, unreadCount } = await service().list()

    expect(items.map((item) => item.id)).toEqual([
      'demo-notification-1',
      'demo-notification-2',
      'demo-notification-3',
      'demo-notification-4',
      'demo-notification-5',
      'demo-notification-6',
    ])
    const dates = items.map((item) => item.createdAt)
    expect(dates).toEqual([...dates].sort().reverse())
    expect(unreadCount).toBe(3)
    expect(items.filter((item) => item.readAt === null)).toHaveLength(3)
  })

  it('only holds status changes that exist in the history of the demo repairs', async () => {
    const { items } = await service().list()

    for (const item of items) {
      expect(Object.keys(item).sort()).toEqual([
        'createdAt',
        'id',
        'occurredAt',
        'readAt',
        'repairDisplayNumber',
        'repairId',
        'status',
        'type',
      ])
      expect(item.type).toBe('repair-status-changed')
      const repair = demoRepairs.find((candidate) => candidate.id === item.repairId)!
      expect(item.repairDisplayNumber).toBe(repair.displayNumber)
      // Every event but the opening state, which is a baseline and notifies nothing.
      const changes = repair.statusHistory.slice(0, -1)
      expect(changes).toContainEqual(
        expect.objectContaining({ status: item.status, changedAt: item.occurredAt }),
      )
    }
    const payload = JSON.stringify(items)
    for (const id of SAGE_STATUS_IDS) expect(payload).not.toContain(id)
  })
})

describe('demo read state', () => {
  it('marks the given notifications as read and ignores unknown or already read IDs', async () => {
    const notifications = service()

    expect(await notifications.markRead({ ids: ['demo-notification-2', 'not-mine'] })).toBe(1)
    expect(await notifications.unreadCount()).toBe(2)
    expect(await notifications.markRead({ ids: ['demo-notification-2'] })).toBe(0)
    // Already read in the fixtures: its original read time is kept.
    expect(await notifications.markRead({ ids: ['demo-notification-4'] })).toBe(0)

    const { items } = await notifications.list()
    expect(items.find((item) => item.id === 'demo-notification-2')!.readAt).not.toBeNull()
    expect(items.find((item) => item.id === 'demo-notification-4')!.readAt).toBe(
      '2026-10-23T18:05:00Z',
    )
    expect(items.find((item) => item.id === 'demo-notification-1')!.readAt).toBeNull()
  })

  it('marks everything as read', async () => {
    const notifications = service()
    expect(await notifications.markRead({ all: true })).toBe(3)
    expect(await notifications.unreadCount()).toBe(0)
    expect((await notifications.list()).unreadCount).toBe(0)
  })

  it('refuses more IDs than the contract allows in one request', async () => {
    const ids = Array.from({ length: 101 }, (_, index) => `id-${index}`)
    await expect(service().markRead({ ids })).rejects.toMatchObject({ code: 'error' })
  })
})

describe('demo scenarios', () => {
  it('returns nothing in the empty scenario', async () => {
    expect(await service('empty').list()).toEqual({ items: [], unreadCount: 0 })
    expect(await service('empty').unreadCount()).toBe(0)
    expect(await service('empty').markRead({ all: true })).toBe(0)
  })

  it.each(['error', 'unauthorised', 'unavailable'] as const)(
    'fails every call in the %s scenario',
    async (scenario) => {
      const failure = { name: 'ServiceError', code: scenario }
      await expect(service(scenario).list()).rejects.toMatchObject(failure)
      await expect(service(scenario).unreadCount()).rejects.toMatchObject(failure)
      await expect(service(scenario).markRead({ all: true })).rejects.toMatchObject(failure)
    },
  )
})
