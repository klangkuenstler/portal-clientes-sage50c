import { describe, expect, it } from 'vitest'
import { demoRepairs } from '@/services/mock/fixtures'
import type { RepairStatus } from '@/types/repair'

// The 27 StatusID values of Sage's TransactionStatus table (API_CONTRACT.md §7). The backend owns
// the Sage → portal mapping and never sends these codes, so they are listed only here, in a test
// that is not bundled, to check that the source the browser downloads contains none of them.
// They are matched exactly as Sage stores them, so ordinary copy such as "a receber" is no match.
const SAGE_STATUS_IDS = [
  'A RECEBER',
  'RECEBER P.MARC',
  '02 TECNICO MARCADA',
  '03 ORCAMENTO EXTERNO',
  '04 AGUARDA MATERIAL',
  '05 EQUIP.TESTE CLIEN',
  '06 EQUIP.TESTE OFICI',
  '07 EQ.TST. OF. VISEU',
  '08 OFICINA',
  '09 OFICINA VISEU',
  '10 OFICINA AGRD. MAT',
  '11 OF.VISEU AG.MAT.',
  '12 OF. AG.RESP. M.',
  '13 OF. VISEU AG.R.M.',
  '14 OFICINA ORCAMENT',
  '15 OF.AGRD.RESP. CLI',
  '16 OF. VISEU ORCAMEN',
  '17 OF.VISEU AG.R.CLI',
  '18 NULO/CLIENTE DES',
  '19 PRONTO',
  '20 ENTREGUE/CONCLUID',
  '21 ACEITACAO ORC',
  '22 CLIENTE INCONTAC',
  '23 RECLAMACAO',
  '24 AG. RESP. CLIENTE',
  '25 AG. RESP. MARCA',
  '26 CLIENTE N.PODE',
]

// Everything that can be compiled into the bundle: index.html and all of src/ except the tests.
const bundledSources = import.meta.glob<string>(
  ['../**/*', '../../index.html', '!../__tests__/**'],
  { query: '?raw', import: 'default', eager: true },
)

// The portal statuses approved by Megactec on 2026-12-03, and the fallback for an unmapped state
// (API_CONTRACT.md §7). Only `completed` and `cancelled` close a repair.
const PORTAL_STATUSES: RepairStatus[] = [
  { key: 'registered', label: 'Pedido registado', tone: 'neutral' },
  { key: 'visit_scheduled', label: 'Visita técnica agendada', tone: 'info' },
  { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  { key: 'testing_at_customer', label: 'Em teste', tone: 'info' },
  { key: 'awaiting_parts', label: 'A aguardar material', tone: 'warning' },
  { key: 'quoting', label: 'Em orçamentação', tone: 'info' },
  { key: 'awaiting_customer', label: 'A aguardar a sua resposta', tone: 'warning' },
  { key: 'awaiting_customer', label: 'A aguardar contacto', tone: 'warning' },
  { key: 'awaiting_customer', label: 'A aguardar disponibilidade', tone: 'warning' },
  { key: 'awaiting_brand', label: 'A aguardar resposta do fabricante', tone: 'warning' },
  { key: 'under_review', label: 'Em análise', tone: 'info' },
  { key: 'ready', label: 'Pronto', tone: 'success' },
  { key: 'completed', label: 'Concluído', tone: 'success' },
  { key: 'cancelled', label: 'Cancelado', tone: 'neutral' },
  { key: 'unknown', label: 'Estado em atualização', tone: 'neutral' },
]
const CLOSING_KEYS = ['completed', 'cancelled']

describe('Sage status codes stay out of the frontend', () => {
  it('has no Sage StatusID in the source that is bundled', () => {
    const paths = Object.keys(bundledSources)
    expect(paths).toContain('../services/mock/fixtures.ts')
    expect(paths).toContain('../views/RepairDetailView.vue')
    expect(paths).toContain('../assets/main.css')
    expect(paths).toContain('../../index.html')

    const found = Object.entries(bundledSources).flatMap(([path, source]) =>
      SAGE_STATUS_IDS.filter((id) => source.includes(id)).map((id) => `${path}: ${id}`),
    )
    expect(found).toEqual([])
  })
})

describe('demo repair statuses', () => {
  it('uses only the portal statuses approved by Megactec', () => {
    const statuses = demoRepairs.flatMap((repair) => [
      repair.status,
      ...repair.statusHistory.map((event) => event.status),
    ])
    for (const status of statuses) expect(PORTAL_STATUSES).toContainEqual(status)
  })

  it('closes a repair only in a status approved as closed', () => {
    for (const repair of demoRepairs) {
      expect(repair.isClosed).toBe(CLOSING_KEYS.includes(repair.status.key))
    }
  })
})
