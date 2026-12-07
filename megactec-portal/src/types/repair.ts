// Portal-facing contract, as defined in docs/AGENTS/API_CONTRACT.md §4.1 and §4.6.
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

// A part applied on the PAT (API_CONTRACT.md §4.6). It carries the article name and the quantity
// and nothing else: no price, cost, discount or total, no article reference and no free text.
export interface RepairPart {
  description: string
  quantity: number
}

export interface RepairDetail extends RepairSummary {
  problemDescription: string | null
  statusHistory: RepairStatusEvent[]
  // [] when the PAT has no parts. Labour, travel and the other non-part lines are left out by
  // the backend.
  parts: RepairPart[]
}
