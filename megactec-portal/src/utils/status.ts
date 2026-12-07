import type { RepairDocumentType, RepairStatus } from '@/types/repair'

interface SageStatusRule {
  key: string
  label: string
  tone: RepairStatus['tone']
}

// Mapping of the 27 StatusID values verified in TransactionStatus (restored MEGA), with labels,
// tones and closure approved by Megactec on 2026-12-03 (docs/AGENTS/API_CONTRACT.md §7).
// In production this mapping belongs to the backend; here it only feeds the demo fixtures.
// Only the portal key, label and tone leave this module: the Sage StatusID is never returned.
// 'A RECEBER' is the entry state (origin of most transitions), not "ready".
const SAGE_STATUS_MAP: Record<string, SageStatusRule> = {
  'A RECEBER': { key: 'registered', label: 'Pedido registado', tone: 'neutral' },
  'RECEBER P.MARC': { key: 'registered', label: 'Pedido registado', tone: 'neutral' },
  '02 TECNICO MARCADA': { key: 'visit_scheduled', label: 'Visita técnica agendada', tone: 'info' },
  '03 ORCAMENTO EXTERNO': { key: 'quoting', label: 'Em orçamentação', tone: 'info' },
  '04 AGUARDA MATERIAL': { key: 'awaiting_parts', label: 'A aguardar material', tone: 'warning' },
  '05 EQUIP.TESTE CLIEN': { key: 'testing_at_customer', label: 'Em teste', tone: 'info' },
  '06 EQUIP.TESTE OFICI': { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  '07 EQ.TST. OF. VISEU': { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  '08 OFICINA': { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  '09 OFICINA VISEU': { key: 'in_workshop', label: 'Em reparação', tone: 'info' },
  '10 OFICINA AGRD. MAT': { key: 'awaiting_parts', label: 'A aguardar material', tone: 'warning' },
  '11 OF.VISEU AG.MAT.': { key: 'awaiting_parts', label: 'A aguardar material', tone: 'warning' },
  '12 OF. AG.RESP. M.': {
    key: 'awaiting_brand',
    label: 'A aguardar resposta do fabricante',
    tone: 'warning',
  },
  '13 OF. VISEU AG.R.M.': {
    key: 'awaiting_brand',
    label: 'A aguardar resposta do fabricante',
    tone: 'warning',
  },
  '14 OFICINA ORCAMENT': { key: 'quoting', label: 'Em orçamentação', tone: 'info' },
  '15 OF.AGRD.RESP. CLI': {
    key: 'awaiting_customer',
    label: 'A aguardar a sua resposta',
    tone: 'warning',
  },
  '16 OF. VISEU ORCAMEN': { key: 'quoting', label: 'Em orçamentação', tone: 'info' },
  '17 OF.VISEU AG.R.CLI': {
    key: 'awaiting_customer',
    label: 'A aguardar a sua resposta',
    tone: 'warning',
  },
  '18 NULO/CLIENTE DES': { key: 'cancelled', label: 'Cancelado', tone: 'neutral' },
  '19 PRONTO': { key: 'ready', label: 'Pronto', tone: 'success' },
  '20 ENTREGUE/CONCLUID': { key: 'completed', label: 'Concluído', tone: 'success' },
  '21 ACEITACAO ORC': { key: 'quoting', label: 'Em orçamentação', tone: 'info' },
  '22 CLIENTE INCONTAC': {
    key: 'awaiting_customer',
    label: 'A aguardar contacto',
    tone: 'warning',
  },
  '23 RECLAMACAO': { key: 'under_review', label: 'Em análise', tone: 'info' },
  '24 AG. RESP. CLIENTE': {
    key: 'awaiting_customer',
    label: 'A aguardar a sua resposta',
    tone: 'warning',
  },
  '25 AG. RESP. MARCA': {
    key: 'awaiting_brand',
    label: 'A aguardar resposta do fabricante',
    tone: 'warning',
  },
  '26 CLIENTE N.PODE': {
    key: 'awaiting_customer',
    label: 'A aguardar disponibilidade',
    tone: 'warning',
  },
}

const UNKNOWN_STATUS: RepairStatus = {
  key: 'unknown',
  label: 'Estado em atualização',
  tone: 'neutral',
}

// Unmapped or empty codes get the 'unknown' key and a neutral generic label: raw Sage StatusIDs
// are internal vocabulary and must never reach the pages.
export function mapSageStatus(rawCode: string | null | undefined): RepairStatus {
  const normalized = rawCode?.trim().toUpperCase() ?? ''
  const matched = normalized ? SAGE_STATUS_MAP[normalized] : undefined
  return matched
    ? { key: matched.key, label: matched.label, tone: matched.tone }
    : { ...UNKNOWN_STATUS }
}

export function formatDocumentType(documentType: RepairDocumentType): string {
  return documentType === 'PAT' ? 'Pedido de Assistência Técnica (PAT)' : 'Processo de reparação'
}
