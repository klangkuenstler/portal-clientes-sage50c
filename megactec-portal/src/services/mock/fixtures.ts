import type { Equipment, RepairDetail } from '@/types/repair'
import { mapSageStatus } from '@/utils/status'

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

export const demoRepairs: RepairDetail[] = [
  {
    id: 'demo-repair-1',
    displayNumber: 'PAT DEMO/42',
    documentType: 'PAT',
    equipment: washer,
    status: mapSageStatus('04 AGUARDA MATERIAL'),
    isClosed: false,
    openedAt: '2026-10-20T09:30:00Z',
    updatedAt: '2026-10-29T14:20:00Z',
    // Maps to the PAT observations (SaleTransaction.Comments), never Campos Extra.
    problemDescription: 'O equipamento não escoa a água no final do programa de lavagem.',
    statusHistory: [
      {
        id: 'demo-hist-1',
        status: mapSageStatus('04 AGUARDA MATERIAL'),
        changedAt: '2026-10-29T14:20:00Z',
      },
      {
        id: 'demo-hist-2',
        status: mapSageStatus('08 OFICINA'),
        changedAt: '2026-10-21T10:00:00Z',
      },
      {
        id: 'demo-hist-9',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-10-20T09:30:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-2',
    displayNumber: 'PAT DEMO/45',
    documentType: 'PAT',
    equipment: dishwasher,
    status: mapSageStatus('08 OFICINA'),
    isClosed: false,
    openedAt: '2026-10-27T10:00:00Z',
    updatedAt: '2026-10-28T11:45:00Z',
    problemDescription: 'A máquina interrompe o programa antes de terminar.',
    statusHistory: [
      {
        id: 'demo-hist-3',
        status: mapSageStatus('08 OFICINA'),
        changedAt: '2026-10-28T11:45:00Z',
      },
      {
        id: 'demo-hist-10',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-10-27T10:00:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-3',
    displayNumber: 'PAT DEMO/38',
    documentType: 'PAT',
    equipment: oven,
    status: mapSageStatus('19 PRONTO'),
    isClosed: false,
    openedAt: '2026-10-15T14:00:00Z',
    updatedAt: '2026-10-26T16:10:00Z',
    problemDescription: null,
    statusHistory: [
      {
        id: 'demo-hist-4',
        status: mapSageStatus('19 PRONTO'),
        changedAt: '2026-10-26T16:10:00Z',
      },
      {
        id: 'demo-hist-5',
        status: mapSageStatus('02 TECNICO MARCADA'),
        changedAt: '2026-10-16T09:00:00Z',
      },
      {
        id: 'demo-hist-8',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-10-15T14:00:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-4',
    displayNumber: 'PAT DEMO/11',
    documentType: 'PAT',
    equipment: washer,
    // Closure of this status was approved by Megactec on 2026-12-03 (API_CONTRACT.md §7).
    status: mapSageStatus('20 ENTREGUE/CONCLUID'),
    isClosed: true,
    openedAt: '2026-03-02T10:00:00Z',
    updatedAt: '2026-03-09T15:00:00Z',
    problemDescription: 'Verificação de ruído durante a centrifugação.',
    statusHistory: [
      {
        id: 'demo-hist-6',
        status: mapSageStatus('20 ENTREGUE/CONCLUID'),
        changedAt: '2026-03-09T15:00:00Z',
      },
      {
        id: 'demo-hist-11',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-03-02T10:00:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-5',
    displayNumber: 'PAT DEMO/47',
    documentType: 'PAT',
    // No equipment on the PAT, or equipment recorded under another customer (API_CONTRACT.md §2).
    equipment: null,
    status: mapSageStatus('02 TECNICO MARCADA'),
    isClosed: false,
    openedAt: '2026-10-22T08:15:00Z',
    updatedAt: '2026-10-23T09:40:00Z',
    problemDescription: 'Pedido de verificação no local.',
    statusHistory: [
      {
        id: 'demo-hist-12',
        status: mapSageStatus('02 TECNICO MARCADA'),
        changedAt: '2026-10-23T09:40:00Z',
      },
      {
        id: 'demo-hist-13',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-10-22T08:15:00Z',
      },
    ],
  },
]
