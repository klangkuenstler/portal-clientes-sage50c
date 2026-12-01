import type { Equipment, RepairDetail } from '@/types/repair'
import { mapSageStatus } from '@/utils/status'

// Entirely synthetic: one demo customer's records aligned with Sage 50c PAT / Folha de Obra
// and UserDefinedImpute (EQUIPAMENTO) structure. Never commit real customer records.
const washer: Equipment = {
  id: 'demo-equipment-1',
  name: 'Máquina de lavar roupa',
  brand: 'Bosch',
  model: 'Modelo de demonstração A',
  serialNumber: 'DEMO-MLR-001',
  underWarranty: false,
  purchaseDate: '2023-05-12',
}

const dishwasher: Equipment = {
  id: 'demo-equipment-2',
  name: 'Máquina de lavar loiça',
  brand: 'Siemens',
  model: 'Modelo de demonstração B',
  serialNumber: 'DEMO-MLL-002',
  underWarranty: true,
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
    displayNumber: 'PAT DEMO-2026-0042',
    documentType: 'PAT',
    equipment: washer,
    status: mapSageStatus('04 AGUARDA MATERIAL'),
    isClosed: false,
    openedAt: '2026-10-20T09:30:00Z',
    updatedAt: '2026-10-29T14:20:00Z',
    // Maps to Sage Totais -> Observações (ItemTransaction.Comments), never Campos Extra.
    problemDescription: 'O equipamento não escoa a água no final do programa de lavagem.',
    publicNotes: [
      {
        id: 'demo-note-1',
        text: 'A peça necessária à reparação foi encomendada. A data de conclusão ainda não está disponível.',
        publishedAt: '2026-10-29T14:20:00Z',
      },
      {
        id: 'demo-note-2',
        text: 'O equipamento foi recebido e encaminhado para diagnóstico.',
        publishedAt: '2026-10-20T09:30:00Z',
      },
    ],
    statusHistory: [
      {
        id: 'demo-hist-1',
        status: mapSageStatus('04 AGUARDA MATERIAL'),
        changedAt: '2026-10-29T14:20:00Z',
      },
      {
        id: 'demo-hist-2',
        status: mapSageStatus('08 OFICINA'),
        changedAt: '2026-10-20T09:30:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-2',
    displayNumber: 'FO DEMO-2026-0045',
    documentType: 'FOLHA_OBRA',
    equipment: dishwasher,
    status: mapSageStatus('08 OFICINA'),
    isClosed: false,
    openedAt: '2026-10-27T10:00:00Z',
    updatedAt: '2026-10-28T11:45:00Z',
    problemDescription: 'A máquina interrompe o programa antes de terminar.',
    publicNotes: [],
    statusHistory: [
      {
        id: 'demo-hist-3',
        status: mapSageStatus('08 OFICINA'),
        changedAt: '2026-10-28T11:45:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-3',
    displayNumber: 'PAT DEMO-2026-0038',
    documentType: 'PAT',
    equipment: oven,
    status: mapSageStatus('A RECEBER'),
    isClosed: false,
    openedAt: '2026-10-15T14:00:00Z',
    updatedAt: '2026-10-26T16:10:00Z',
    problemDescription: null,
    publicNotes: [
      {
        id: 'demo-note-3',
        text: 'A reparação e os testes foram concluídos. Contacte a Megactec para combinar a entrega do equipamento.',
        publishedAt: '2026-10-26T16:10:00Z',
      },
    ],
    statusHistory: [
      {
        id: 'demo-hist-4',
        status: mapSageStatus('A RECEBER'),
        changedAt: '2026-10-26T16:10:00Z',
      },
      {
        id: 'demo-hist-5',
        status: mapSageStatus('02 TECNICO MARCADA'),
        changedAt: '2026-10-16T09:00:00Z',
      },
    ],
  },
  {
    id: 'demo-repair-4',
    displayNumber: 'FO DEMO-2026-0011',
    documentType: 'FOLHA_OBRA',
    equipment: washer,
    // Closed status label in demo; exact Sage closed status code will be validated via GetStatusRS().
    status: mapSageStatus(undefined, 'Concluída'),
    isClosed: true,
    openedAt: '2026-03-02T10:00:00Z',
    updatedAt: '2026-03-09T15:00:00Z',
    problemDescription: 'Verificação de ruído durante a centrifugação.',
    publicNotes: [
      {
        id: 'demo-note-4',
        text: 'O equipamento foi entregue após a conclusão da reparação.',
        publishedAt: '2026-03-09T15:00:00Z',
      },
    ],
    statusHistory: [
      {
        id: 'demo-hist-6',
        status: mapSageStatus(undefined, 'Concluída'),
        changedAt: '2026-03-09T15:00:00Z',
      },
    ],
  },
]
