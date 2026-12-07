import type { PortalNotification } from '@/types/notification'
import type { Equipment, RepairDetail, RepairStatus } from '@/types/repair'

// Entirely synthetic: one demo customer's records aligned with Sage 50c PAT documents
// and UserDefinedImpute (EQUIPAMENTO) structure. Never commit real customer records.
// `underWarranty` is always null: warranty is out of scope (API_CONTRACT.md §4.3).
const washer: Equipment = {
  id: 'demo-equipment-1',
  name: 'Máquina de lavar roupa',
  brand: 'Bosch',
  model: 'Modelo de demonstração A',
  serialNumber: 'DEMO-MLR-001',
  underWarranty: null,
  purchaseDate: '2023-05-12',
}

const dishwasher: Equipment = {
  id: 'demo-equipment-2',
  name: 'Máquina de lavar loiça',
  brand: 'Siemens',
  model: 'Modelo de demonstração B',
  serialNumber: 'DEMO-MLL-002',
  underWarranty: null,
  purchaseDate: '2026-02-18',
}

const oven: Equipment = {
  id: 'demo-equipment-3',
  name: 'Forno elétrico',
  brand: 'Teka',
  model: null,
  serialNumber: null,
  underWarranty: null,
  purchaseDate: null,
}

// The statuses the demo shows, written as the backend sends them (API_CONTRACT.md §7): the
// portal key, label and tone approved by Megactec on 2026-12-03. The Sage → portal mapping
// belongs to the backend, so no Sage status code may appear in this or any other bundled file.
const portalStatus = {
  registered: { key: 'registered', label: 'Pedido registado', tone: 'neutral' },
  visitScheduled: { key: 'visit_scheduled', label: 'Visita técnica agendada', tone: 'info' },
  inWorkshop: { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  awaitingParts: { key: 'awaiting_parts', label: 'A aguardar material', tone: 'warning' },
  ready: { key: 'ready', label: 'Pronto', tone: 'success' },
  completed: { key: 'completed', label: 'Concluído', tone: 'success' },
} satisfies Record<string, RepairStatus>

export const demoRepairs: RepairDetail[] = [
  {
    id: 'demo-repair-1',
    displayNumber: 'PAT DEMO/42',
    documentType: 'PAT',
    equipment: washer,
    status: portalStatus.awaitingParts,
    isClosed: false,
    openedAt: '2026-10-20T09:30:00Z',
    updatedAt: '2026-10-29T14:20:00Z',
    // Maps to the PAT observations (SaleTransaction.Comments), never Campos Extra.
    problemDescription: 'O equipamento não escoa a água no final do programa de lavagem.',
    statusHistory: [
      {
        id: 'demo-hist-1',
        status: portalStatus.awaitingParts,
        changedAt: '2026-10-29T14:20:00Z',
      },
      {
        id: 'demo-hist-2',
        status: portalStatus.inWorkshop,
        changedAt: '2026-10-21T10:00:00Z',
      },
      {
        id: 'demo-hist-9',
        status: portalStatus.registered,
        changedAt: '2026-10-20T09:30:00Z',
      },
    ],
    // Parts applied on the PAT (API_CONTRACT.md §4.6): invented article names and quantities only.
    // Labour, travel, gas charge, miscellaneous and consumables lines are not parts and are
    // never listed, and no value or article reference is ever part of a part.
    parts: [],
  },
  {
    id: 'demo-repair-2',
    displayNumber: 'PAT DEMO/45',
    documentType: 'PAT',
    equipment: dishwasher,
    status: portalStatus.inWorkshop,
    isClosed: false,
    openedAt: '2026-10-27T10:00:00Z',
    updatedAt: '2026-10-28T11:45:00Z',
    problemDescription: 'A máquina interrompe o programa antes de terminar.',
    statusHistory: [
      {
        id: 'demo-hist-3',
        status: portalStatus.inWorkshop,
        changedAt: '2026-10-28T11:45:00Z',
      },
      {
        id: 'demo-hist-10',
        status: portalStatus.registered,
        changedAt: '2026-10-27T10:00:00Z',
      },
    ],
    parts: [{ description: 'Bomba de escoamento', quantity: 1 }],
  },
  {
    id: 'demo-repair-3',
    displayNumber: 'PAT DEMO/38',
    documentType: 'PAT',
    equipment: oven,
    status: portalStatus.ready,
    isClosed: false,
    openedAt: '2026-10-15T14:00:00Z',
    updatedAt: '2026-10-26T16:10:00Z',
    problemDescription: null,
    statusHistory: [
      {
        id: 'demo-hist-4',
        status: portalStatus.ready,
        changedAt: '2026-10-26T16:10:00Z',
      },
      {
        id: 'demo-hist-5',
        status: portalStatus.visitScheduled,
        changedAt: '2026-10-16T09:00:00Z',
      },
      {
        id: 'demo-hist-8',
        status: portalStatus.registered,
        changedAt: '2026-10-15T14:00:00Z',
      },
    ],
    parts: [
      { description: 'Resistência superior do forno', quantity: 1 },
      { description: 'Termóstato de segurança', quantity: 1 },
    ],
  },
  {
    id: 'demo-repair-4',
    displayNumber: 'PAT DEMO/11',
    documentType: 'PAT',
    equipment: washer,
    // Closure of this status was approved by Megactec on 2026-12-03 (API_CONTRACT.md §7).
    status: portalStatus.completed,
    isClosed: true,
    openedAt: '2026-03-02T10:00:00Z',
    updatedAt: '2026-03-09T15:00:00Z',
    problemDescription: 'Verificação de ruído durante a centrifugação.',
    statusHistory: [
      {
        id: 'demo-hist-6',
        status: portalStatus.completed,
        changedAt: '2026-03-09T15:00:00Z',
      },
      {
        id: 'demo-hist-11',
        status: portalStatus.registered,
        changedAt: '2026-03-02T10:00:00Z',
      },
    ],
    parts: [
      { description: 'Rolamento do tambor', quantity: 2 },
      { description: 'Retentor do tambor', quantity: 1 },
      { description: 'Correia de transmissão', quantity: 1 },
    ],
  },
  {
    id: 'demo-repair-5',
    displayNumber: 'PAT DEMO/47',
    documentType: 'PAT',
    // No equipment on the PAT, or equipment recorded under another customer (API_CONTRACT.md §2).
    equipment: null,
    status: portalStatus.visitScheduled,
    isClosed: false,
    openedAt: '2026-10-22T08:15:00Z',
    updatedAt: '2026-10-23T09:40:00Z',
    problemDescription: 'Pedido de verificação no local.',
    statusHistory: [
      {
        id: 'demo-hist-12',
        status: portalStatus.visitScheduled,
        changedAt: '2026-10-23T09:40:00Z',
      },
      {
        id: 'demo-hist-13',
        status: portalStatus.registered,
        changedAt: '2026-10-22T08:15:00Z',
      },
    ],
    parts: [],
  },
]

// One notification per status change of a demo repair, taken from its status history so the
// two can never disagree. The opening state is a baseline and notifies nothing, and the repair
// closed in March predates the demo account (API_CONTRACT.md §6). `createdAt` equals the event
// time: the demo has no poller, so there is no detection delay to show.
function statusChangeNotification(
  id: string,
  repairId: string,
  historyEventId: string,
  readAt: string | null,
): PortalNotification {
  const repair = demoRepairs.find((item) => item.id === repairId)
  const event = repair?.statusHistory.find((item) => item.id === historyEventId)
  if (!repair || !event?.changedAt) {
    throw new Error(`Demo notification ${id} does not match a status change in the fixtures.`)
  }
  return {
    id,
    type: 'repair-status-changed',
    repairId: repair.id,
    repairDisplayNumber: repair.displayNumber,
    status: { ...event.status },
    occurredAt: event.changedAt,
    createdAt: event.changedAt,
    readAt,
  }
}

export const demoNotifications: PortalNotification[] = [
  statusChangeNotification('demo-notification-1', 'demo-repair-1', 'demo-hist-1', null),
  statusChangeNotification('demo-notification-2', 'demo-repair-2', 'demo-hist-3', null),
  statusChangeNotification('demo-notification-3', 'demo-repair-3', 'demo-hist-4', null),
  statusChangeNotification(
    'demo-notification-4',
    'demo-repair-5',
    'demo-hist-12',
    '2026-10-23T18:05:00Z',
  ),
  statusChangeNotification(
    'demo-notification-5',
    'demo-repair-1',
    'demo-hist-2',
    '2026-10-21T19:30:00Z',
  ),
  statusChangeNotification(
    'demo-notification-6',
    'demo-repair-3',
    'demo-hist-5',
    '2026-10-16T12:10:00Z',
  ),
]
