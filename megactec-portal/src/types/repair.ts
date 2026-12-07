// Portal-facing contract, as defined in docs/AGENTS/API_CONTRACT.md §4.1.
// The backend owns the Sage status mapping; the browser never receives a Sage StatusID.
export type StatusTone = 'neutral' | 'info' | 'warning' | 'success'
export type RepairDocumentType = 'PAT'

export interface RepairStatus {
  // Portal key from the backend's status map (API_CONTRACT.md §7); 'unknown' when unmapped.
  key: string
  label: string
  tone: StatusTone
}

export interface Equipment {
  id: string
  name: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  // Always null: warranty is out of scope (API_CONTRACT.md §4.3) and is not displayed.
  underWarranty: boolean | null
  purchaseDate: string | null
}

export interface RepairSummary {
  id: string
  displayNumber: string
  documentType: RepairDocumentType
  // null when the PAT has no equipment, or its equipment is recorded under another customer.
  equipment: Equipment | null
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
  statusHistory: RepairStatusEvent[]
}
