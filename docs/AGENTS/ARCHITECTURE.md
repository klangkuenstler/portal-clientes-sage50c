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
- **Repair documents**: `Vendas` documents **PAT (`Pedido Assistência Técnica`)** (`ItemTransaction` / `DSOItemTransaction`). Folhas de Obra (`FO`) also exist in Sage but are not repair documents for the portal: Megactec decided on 2026-12-03 that only `PAT` is shown (`API_CONTRACT.md` §4.5).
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
  utils/format.ts
  assets/main.css
```

## Portal-facing contract (aligned with verified Sage 50c concepts)
```ts
type StatusTone = 'neutral' | 'info' | 'warning' | 'success'
type RepairDocumentType = 'PAT' // Folhas de Obra are not shown

interface Equipment {
  id: string // opaque portal ID, never the Sage CustomerImputeID
  name: string // CustomerImpute.Description
  brand: string | null // MARCA
  model: string | null // MODELO
  serialNumber: string | null // SN
  underWarranty: boolean | null // always null: warranty is out of scope and not displayed
  purchaseDate: string | null // DATA DE COMPRA
}

interface RepairStatus {
  key: string // portal key (API_CONTRACT.md §7), 'unknown' if unmapped; never the raw Sage StatusID
  label: string
  tone: StatusTone
}

interface RepairSummary {
  id: string
  displayNumber: string
  documentType: RepairDocumentType
  equipment: Equipment | null // null when the PAT has no equipment or it belongs to another customer
  status: RepairStatus
  isClosed: boolean
  openedAt: string | null
  updatedAt: string | null
}

interface RepairDetail extends RepairSummary {
  problemDescription: string | null // Totais -> Observações (ItemTransaction.Comments)
  statusHistory: { id: string; status: RepairStatus; changedAt: string | null }[]
  parts: { description: string; quantity: number }[] // [] when none; article name and quantity only
}
```
`API_CONTRACT.md` §4.1 and §4.6 are the authoritative definition; `src/types/repair.ts` follows them.

## Service layer rules
- Components call typed services; services decide whether to use mock or real API.
- Never scatter hard-coded sample data across views.
- Use explicit `loading`, `empty`, `error`, `unauthorised` and `unavailable` states.
- Dates use unambiguous ISO values in transport; display `pt-PT` local formatting.
- Backend owns state mapping, sanitisation of the `PAT` observations, customer authorization and file access.
- Never assume polling/webhooks/events exist until verified. UI should be designed to support refresh.
- Avoid leaking private details through error messages, logs or fixture commits.

## Database investigation status
Read [SAGE_DATABASE.md](SAGE_DATABASE.md) before database or integration work. On 2026-11-05, the restored `MEGA` backup was inspected and confirmed to contain business records: `SaleTransaction` (`PAT`) for repair requests, `Customer`, `CustomerImpute` / `UserDefinedImpute` for equipment, and `TransactionStatus` / `TransactionStatusFlowHistory` for states and history. Document identity is `(TransSerial, TransDocument, TransDocNumber)`.

The guide records observed ownership mismatches, missing equipment, private fields and timestamp limitations. It distinguishes schema evidence from unresolved authorisation, public-data and production-integration decisions. `ReportViewsData` contains reporting configuration. The earlier `DWConfiguration` inspection concerned infrastructure tables and is superseded for business-schema discovery.

## Implemented frontend demo (updated December 2026)
- The app lives in `megactec-portal/`. Dashboard, repair list/detail and not-found routes are implemented with responsive shared layout components.
- `src/types/repair.ts` follows `API_CONTRACT.md` §4.1: `PAT` only, `equipment` nullable, `underWarranty` always `null` (warranty is not displayed), the `PAT` observations as the only free text, and `statusHistory`. The demo fixtures (`src/services/mock/fixtures.ts`) write each status directly as the portal `key`, label and tone approved by Megactec on 2026-12-03 (`API_CONTRACT.md` §7). The frontend holds no Sage → portal status table: the mapping belongs to the backend (`PortalStatusMap`), and `src/__tests__/status.spec.ts` fails if a Sage `StatusID` appears in `index.html` or in `src/` outside the tests.
- Parts applied (`API_CONTRACT.md` §4.6): `RepairDetail.parts` is shown by `src/components/repairs/RepairParts.vue` in the repair detail, as article name and quantity, with a sentence when the list is empty. No value, article reference or free text exists in the type. The demo fixtures list invented parts only and never labour, travel, gas charge, miscellaneous or consumables lines; in the real backend that exclusion is done on the server. `src/__tests__/repairParts.spec.ts` fails if the section shows anything besides the name and the quantity of each part, or if a currency or a money label appears on the page.
- Views access `RepairService.list()` / `get(id)` through `src/services/index.ts`. Only the mock adapter exists; no HTTP endpoints are assumed. The mock list is ordered by latest update and uses one synthetic customer's records.
- `src/stores/demo.ts` selects normal, empty, error, unauthorised or unavailable scenarios. `useResource` discards stale requests and clears earlier data while reloading. This supports UI demonstrations, not real authentication or access control.
- A backend implementation must derive the customer scope from the authenticated session, validate Sage state/closure mappings and explicitly exclude `Campos Extra` / internal fields. Client routing and fixture selection do not provide security.
- Login, activation and recovery screens run on the demo `AuthService` (`src/services/mock/auth.ts`), which follows the contract's rules: `account-exists` and `email-in-use` (only for an email another account holds verified) on activation, email login only with a verified email, and an identifier with `@` treated as an email, otherwise as a phone. It sends no SMS or email and is not real authentication.
- Notifications (`/notificacoes`) follow `API_CONTRACT.md` §6: `src/types/notification.ts`, `NotificationService` (`list`, `unreadCount`, `markRead`) and its demo in `src/services/mock/notifications.ts`. The demo notifications are built from the status history of the demo repairs; the read state is in memory only. `src/stores/notifications.ts` keeps just the unread count for the menu and is reset when the account changes. "Marcar todas como lidas" sends the IDs on screen (in requests of at most 100), not `{ all: true }`, so a notification the customer has not been shown stays unread. `AuthService.resendEmailVerification()` maps to `POST /api/me/email/verification`; the demo sends nothing and says so. The page that receives the confirmation link (`POST /api/me/email/verify`) is not built.
- The Windows x86 `50c-API` backend adapter, the HTTP adapters and notification delivery remain future work. The demo does not establish their production readiness.
