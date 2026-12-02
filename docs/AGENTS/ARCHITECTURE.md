# Architecture and data contracts

## Intended separation
```text
Customer browser
  -> Vue 3 SPA (Vue Router, Pinia, Tailwind)
  -> authenticated backend API (not implemented yet)
  -> Windows x86 .NET Framework Sage adapter (sage-portugal/50c-API: CRTL / MEGA)
  -> portal-owned storage (accounts, customer-ID mapping, notifications as needed)
```

Sage remains authoritative for business data. Do not clone its full database schema into the portal. No direct browser-to-Sage/database connections. Backend authorisation must scope every query and document by the authenticated Sage `CustomerID`.

## Verified Sage 50c integration (`50c-API`)
- **Library & runtime**: `sage-portugal/50c-API` (`S50cAPI22.dll`, `S50cBO22.dll`, `S50cDL22.dll`), running on **Windows x86 .NET Framework** (COM interop) with product `CRTL` (Sage 50c Loja) and company ID `MEGA`. Requires `C:\ProgramData\Sage50\Sage 50.ini` pointing to the Sage data folder (`ShareDataFolder`).
- **Repair documents**: `Vendas` documents **PAT (`Pedido Assistência Técnica`)** and **Folha de Obra** (`ItemTransaction` / `DSOItemTransaction`).
- **Equipment (`EQUIPAMENTO`)**: Built-in **Campos de Imputação a Cliente** (`UserDefinedImpute` via `DSOCustomer.GetCustomerImputeList` / `GetCustomerImpute` / `GetCustomerImputeExtractRS`, linked on documents via `ItemTransaction.CustomerImpute`). Verified `DataFields`: `MARCA`, `MODELO`, `CodINDUSTRIAL`, `SN`, `GARANTIA`, `DATA DE COMPRA`, `DOC COMPRA`, `LOJISTA` (plus `CustomerImputeID`, `Description`, `Comments`, `Discontinued`).
- **Statuses & history**: Configured via `Gestão de estados de documentos` (`ItemTransaction.CurrentStatusID`, `DSOTransactionStatus.GetStatusRS()`, `GetTransactionStatusFlowHistoryRS(...)`). Observed `PAT` statuses: `02 TECNICO MARCADA`, `04 AGUARDA MATERIAL`, `08 OFICINA`, `09 OFICINA VISEU`, `22 CLIENTE INCONTAC` / `CLIENTE INCONTACTAVEL`, `A RECEBER`. Full catalog and `isClosed` rules must be validated against `GetStatusRS()`.
- **Public vs internal isolation (backend-enforced)**:
  - **Safe for customer display**: `ItemTransaction.Comments` (`Totais → Observações`).
  - **Strictly internal (never return to frontend)**: `Campos Extra` (`ItemTransaction.ExtraFieldList` / `DSOExtraFields`, including `Comentário`, `ESTADO | PRIVADO`, `TECNICO`, `CODIGO AVARIA`, `Trabalho Realizado`, `AGENDAMENTO`, `DATA DE CONCLUSAO`, `COD AV FG`, `COD AB FG`), internal costs, and `DOC COMPRA`.
- **Account activation & phone verification (`RF01–RF05`)**:
  - Onboarding and access recovery use a **6-digit single-use activation code** sent to the customer's phone number on file in Sage (`DSOCustomer.GetCustomerIDFromPhone`, checking `MobileTelephone1`/`2` and `Telephone1`..`4`).
  - Backend stores only an HMAC-SHA256 (server-side secret key) of the 6-digit code with short expiry, enforces resend cooldowns and attempt limits, returns non-enumerating responses when a phone number is missing or ambiguous, and binds the verified portal account to a single Sage `CustomerID` in portal storage.
  - SMS/WhatsApp dispatch happens exclusively on the backend; the frontend currently uses a visibly marked demo `AuthService` adapter without sending real SMS messages.
  - Full proposed design (sessions, portal tables, flows, API contract, isolation, phases): `docs/AGENTS/AUTH.md`.

## Suggested frontend layout (adapt to existing repository)
```text
src/
  components/{layout,repairs,ui}/
  views/{DashboardView,RepairsView,RepairDetailView,QuotesView,InvoicesView,ProfileView,LoginView}.vue
  router/
  stores/
  services/{api.ts,mock/}
  types/
  utils/{format.ts,status.ts}
  assets/main.css
```

## Portal-facing contract (aligned with verified Sage 50c concepts)
```ts
type StatusTone = 'neutral' | 'info' | 'warning' | 'success'
type RepairDocumentType = 'PAT' | 'FOLHA_OBRA' | string

interface Equipment {
  id: string // Sage CustomerImputeID
  name: string // UserDefinedImpute.Description
  brand: string | null // MARCA
  model: string | null // MODELO
  serialNumber: string | null // SN
  underWarranty?: boolean | null // GARANTIA
  purchaseDate?: string | null // DATA DE COMPRA
}

interface RepairStatus {
  code?: string // Sage CurrentStatusID (validated via GetStatusRS)
  label: string
  tone: StatusTone
}

interface RepairSummary {
  id: string
  displayNumber: string
  documentType?: RepairDocumentType
  equipment: Equipment
  status: RepairStatus
  isClosed: boolean
  openedAt: string | null
  updatedAt: string | null
}

interface RepairDetail extends RepairSummary {
  problemDescription: string | null // Totais -> Observações (ItemTransaction.Comments)
  publicNotes: { id: string; text: string; publishedAt: string | null }[]
  statusHistory?: { id: string; status: RepairStatus; changedAt: string | null }[]
}
```

## Service layer rules
- Components call typed services; services decide whether to use mock or real API.
- Never scatter hard-coded sample data across views.
- Use explicit `loading`, `empty`, `error`, `unauthorised` and `unavailable` states.
- Dates use unambiguous ISO values in transport; display `pt-PT` local formatting.
- Backend owns state mapping, sanitisation of public notes, customer authorization and file access.
- Never assume polling/webhooks/events exist until verified. UI should be designed to support refresh.
- Avoid leaking private details through error messages, logs or fixture commits.

## Database investigation status
Read [SAGE_DATABASE.md](SAGE_DATABASE.md) before database or integration work. On 2026-11-05, the restored `MEGA` backup was inspected and confirmed to contain business records: `SaleTransaction` (`PAT`) for repair requests, `Customer`, `CustomerImpute` / `UserDefinedImpute` for equipment, and `TransactionStatus` / `TransactionStatusFlowHistory` for states and history. Document identity is `(TransSerial, TransDocument, TransDocNumber)`.

The guide records observed ownership mismatches, missing equipment, private fields and timestamp limitations. It distinguishes schema evidence from unresolved authorisation, public-data and production-integration decisions. `ReportViewsData` contains reporting configuration. The earlier `DWConfiguration` inspection concerned infrastructure tables and is superseded for business-schema discovery.

## Implemented frontend demo (updated December 2026)
- The app lives in `megactec-portal/`. Dashboard, repair list/detail and not-found routes are implemented with responsive shared layout components.
- `src/types/repair.ts` and `src/utils/status.ts` align the portal contract with the verified Sage 50c Loja (`PAT` / `Folha de Obra`, `UserDefinedImpute` / `EQUIPAMENTO` including warranty and purchase date, observed `Estado` codes, public `Observações`, and `statusHistory`). Complete `GetStatusRS()` catalog and `isClosed` rules remain backend-validated.
- Views access `RepairService.list()` / `get(id)` through `src/services/index.ts`. Only the mock adapter exists; no HTTP endpoints are assumed. The mock list is ordered by latest update and uses one synthetic customer's records.
- `src/stores/demo.ts` selects normal, empty, error, unauthorised or unavailable scenarios. `useResource` discards stale requests and clears earlier data while reloading. This supports UI demonstrations, not real authentication or access control.
- A backend implementation must derive the customer scope from the authenticated session, validate Sage state/closure mappings and explicitly exclude `Campos Extra` / internal fields. Client routing and fixture selection do not provide security.
- Authentication screens, the Windows x86 `50c-API` backend adapter and notification delivery remain future work. The demo does not establish their production readiness.
