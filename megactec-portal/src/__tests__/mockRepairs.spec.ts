import { describe, expect, it } from 'vitest'
import { createMockRepairService } from '@/services/mock/repairs'
import { demoRepairs } from '@/services/mock/fixtures'
import type { RepairStatus } from '@/types/repair'

const service = createMockRepairService('normal', 0)

// The Sage StatusIDs of the statuses the demo shows; none may reach the pages (API_CONTRACT.md §7).
const SAGE_STATUS_IDS = [
  'A RECEBER',
  '02 TECNICO MARCADA',
  '04 AGUARDA MATERIAL',
  '08 OFICINA',
  '19 PRONTO',
  '20 ENTREGUE/CONCLUID',
]

// Lines that are not parts (API_CONTRACT.md §4.6 rule 1), by name and by article reference.
const NOT_PARTS =
  /m[ãa]o[ -]de[ -]obra|desloca[çc][ãa]o|carga de g[áa]s|artigo diverso|consum[íi]ve/i
const EXCLUDED_REFERENCES = ['E001', 'E002', 'E0003', 'EDV01', 'MTD01']
function expectPortalStatus(status: RepairStatus) {
  expect(Object.keys(status).sort()).toEqual(['key', 'label', 'tone'])
  expect(status.key).toMatch(/^[a-z_]+$/)
}

describe('demo repair data', () => {
  it('sends portal status keys and never a Sage status code', async () => {
    const list = await service.list()
    const details = await Promise.all(list.map((repair) => service.get(repair.id)))

    for (const repair of list) expectPortalStatus(repair.status)
    for (const detail of details) {
      expectPortalStatus(detail.status)
      for (const event of detail.statusHistory) expectPortalStatus(event.status)
    }
    const payload = JSON.stringify([list, details])
    for (const id of SAGE_STATUS_IDS) expect(payload).not.toContain(id)
  })

  it('includes a repair without equipment and never reports warranty', async () => {
    const list = await service.list()
    expect(list.some((repair) => repair.equipment === null)).toBe(true)
    expect((await service.get('demo-repair-5')).equipment).toBeNull()
    const warranties = list.flatMap((repair) =>
      repair.equipment ? [repair.equipment.underWarranty] : [],
    )
    expect(warranties).toHaveLength(4)
    expect(warranties.every((value) => value === null)).toBe(true)
  })
})

describe('demo parts data', () => {
  it('sends only the name and the quantity, and never a line that is not a part', async () => {
    const details = await Promise.all(demoRepairs.map((repair) => service.get(repair.id)))

    expect(details.some((detail) => detail.parts.length > 0)).toBe(true)
    expect(details.some((detail) => detail.parts.length === 0)).toBe(true)
    for (const part of details.flatMap((detail) => detail.parts)) {
      expect(Object.keys(part).sort()).toEqual(['description', 'quantity'])
      expect(part.description.trim()).not.toBe('')
      expect(part.quantity).toBeGreaterThan(0)
      expect(part.description).not.toMatch(NOT_PARTS)
      for (const reference of EXCLUDED_REFERENCES) expect(part.description).not.toContain(reference)
    }
    // The list never carries parts.
    for (const summary of await service.list()) {
      expect(Object.keys(summary).sort()).toEqual([
        'displayNumber',
        'documentType',
        'equipment',
        'id',
        'isClosed',
        'openedAt',
        'status',
        'updatedAt',
      ])
    }
  })
})
