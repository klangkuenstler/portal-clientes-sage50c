import type { RepairDocumentType, RepairStatus } from '@/types/repair'

interface SageStatusRule {
  label: string
  tone: RepairStatus['tone']
}

// Verified Sage 50c Loja (MEGA) status codes observed in Gestão de estados de documentos.
// Complete status catalog and closure rules (isClosed) must be validated via DSOTransactionStatus.GetStatusRS().
const SAGE_STATUS_MAP: Record<string, SageStatusRule> = {
  '02 TECNICO MARCADA': { label: 'Técnico marcado', tone: 'info' },
  '04 AGUARDA MATERIAL': { label: 'A aguardar material', tone: 'warning' },
  '08 OFICINA': { label: 'Em oficina', tone: 'info' },
  '09 OFICINA VISEU': { label: 'Em oficina (Viseu)', tone: 'info' },
  '22 CLIENTE INCONTAC': { label: 'Cliente incontactável', tone: 'warning' },
  '22 CLIENTE INCONTACTAVEL': { label: 'Cliente incontactável', tone: 'warning' },
  'A RECEBER': { label: 'Pronto / A receber', tone: 'success' },
}

export function mapSageStatus(
  rawCode: string | null | undefined,
  fallbackLabel?: string,
): RepairStatus {
  const normalized = rawCode?.trim().toUpperCase() ?? ''
  const matched = normalized ? SAGE_STATUS_MAP[normalized] : undefined
  if (matched) {
    return { code: normalized, label: matched.label, tone: matched.tone }
  }
  const label = fallbackLabel?.trim() || rawCode?.trim() || 'Estado desconhecido'
  return {
    ...(normalized ? { code: normalized } : {}),
    label,
    tone: 'neutral',
  }
}

export function formatDocumentType(documentType?: RepairDocumentType): string {
  if (documentType === 'PAT') return 'Pedido de Assistência Técnica (PAT)'
  if (documentType === 'FOLHA_OBRA') return 'Folha de Obra'
  return documentType?.trim() || 'Processo de reparação'
}
