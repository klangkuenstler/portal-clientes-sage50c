import type { RepairDocumentType, RepairStatus } from '@/types/repair'

interface SageStatusRule {
  label: string
  tone: RepairStatus['tone']
}

// Mapping of the 27 StatusID values verified in TransactionStatus (restored MEGA), with labels,
// tones and closure approved by Megactec on 2026-12-03 (docs/AGENTS/API_CONTRACT.md §7).
// In production this mapping belongs to the backend; here it only feeds the demo fixtures.
// 'A RECEBER' is the entry state (origin of most transitions), not "ready".
const SAGE_STATUS_MAP: Record<string, SageStatusRule> = {
  'A RECEBER': { label: 'Pedido registado', tone: 'neutral' },
  'RECEBER P.MARC': { label: 'Pedido registado', tone: 'neutral' },
  '02 TECNICO MARCADA': { label: 'Visita técnica agendada', tone: 'info' },
  '03 ORCAMENTO EXTERNO': { label: 'Em orçamentação', tone: 'info' },
  '04 AGUARDA MATERIAL': { label: 'A aguardar material', tone: 'warning' },
  '05 EQUIP.TESTE CLIEN': { label: 'Em teste', tone: 'info' },
  '06 EQUIP.TESTE OFICI': { label: 'Em reparação', tone: 'info' },
  '07 EQ.TST. OF. VISEU': { label: 'Em reparação', tone: 'info' },
  '08 OFICINA': { label: 'Em reparação', tone: 'info' },
  '09 OFICINA VISEU': { label: 'Em reparação', tone: 'info' },
  '10 OFICINA AGRD. MAT': { label: 'A aguardar material', tone: 'warning' },
  '11 OF.VISEU AG.MAT.': { label: 'A aguardar material', tone: 'warning' },
  '12 OF. AG.RESP. M.': { label: 'A aguardar resposta do fabricante', tone: 'warning' },
  '13 OF. VISEU AG.R.M.': { label: 'A aguardar resposta do fabricante', tone: 'warning' },
  '14 OFICINA ORCAMENT': { label: 'Em orçamentação', tone: 'info' },
  '15 OF.AGRD.RESP. CLI': { label: 'A aguardar a sua resposta', tone: 'warning' },
  '16 OF. VISEU ORCAMEN': { label: 'Em orçamentação', tone: 'info' },
  '17 OF.VISEU AG.R.CLI': { label: 'A aguardar a sua resposta', tone: 'warning' },
  '18 NULO/CLIENTE DES': { label: 'Cancelado', tone: 'neutral' },
  '19 PRONTO': { label: 'Pronto', tone: 'success' },
  '20 ENTREGUE/CONCLUID': { label: 'Concluído', tone: 'success' },
  '21 ACEITACAO ORC': { label: 'Em orçamentação', tone: 'info' },
  '22 CLIENTE INCONTAC': { label: 'A aguardar contacto', tone: 'warning' },
  '23 RECLAMACAO': { label: 'Em análise', tone: 'info' },
  '24 AG. RESP. CLIENTE': { label: 'A aguardar a sua resposta', tone: 'warning' },
  '25 AG. RESP. MARCA': { label: 'A aguardar resposta do fabricante', tone: 'warning' },
  '26 CLIENTE N.PODE': { label: 'A aguardar disponibilidade', tone: 'warning' },
}

const UNKNOWN_STATUS_LABEL = 'Estado em atualização'

// Unmapped or empty codes get a neutral generic label: raw Sage StatusIDs are internal vocabulary
// and must never be shown to customers.
export function mapSageStatus(rawCode: string | null | undefined): RepairStatus {
  const normalized = rawCode?.trim().toUpperCase() ?? ''
  const matched = normalized ? SAGE_STATUS_MAP[normalized] : undefined
  if (matched) {
    return { code: normalized, label: matched.label, tone: matched.tone }
  }
  return {
    ...(normalized ? { code: normalized } : {}),
    label: UNKNOWN_STATUS_LABEL,
    tone: 'neutral',
  }
}

export function formatDocumentType(documentType?: RepairDocumentType): string {
  if (documentType === 'PAT') return 'Pedido de Assistência Técnica (PAT)'
  if (documentType === 'FOLHA_OBRA') return 'Folha de Obra'
  return documentType?.trim() || 'Processo de reparação'
}
