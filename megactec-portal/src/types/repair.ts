// Portal-facing contract aligned with verified Sage 50c Loja (CRTL) concepts.
// Status closure rules and full GetStatusRS() catalog remain backend-validated.
export type StatusTone = 'neutral' | 'info' | 'warning' | 'success'
export type RepairDocumentType = 'PAT' | 'FOLHA_OBRA' | string

export interface RepairStatus {
  code?: string
  label: string
  tone: StatusTone
}

export interface Equipment {
  id: string
  name: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  underWarranty?: boolean | null
  purchaseDate?: string | null
}

export interface RepairSummary {
  id: string
  displayNumber: string
  documentType?: RepairDocumentType
  equipment: Equipment
  status: RepairStatus
  isClosed: boolean
  openedAt: string | null
  updatedAt: string | null
}

export interface RepairStatusEvent {
  id: string
  status: RepairStatus
  changedAt: string | null
}

export interface RepairDetail extends RepairSummary {
  problemDescription: string | null
  publicNotes: { id: string; text: string; publishedAt: string | null }[]
  statusHistory?: RepairStatusEvent[]
}
