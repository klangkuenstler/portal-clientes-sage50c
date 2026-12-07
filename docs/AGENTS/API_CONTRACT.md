# API contract: Megactec customer portal (proposed)

**Status:** proposal, 2026-12-03. Nothing here is implemented; the frontend in `megactec-portal/` still runs on synthetic mocks. Needs Megactec validation where marked, and a `sage-architect` re-review once the backend design is fixed.

**Evidence labels:**
- **[V]** verified: recorded in `SAGE_DATABASE.md`, or confirmed by read-only catalog/aggregate queries on the restored `MEGA` backup on 2026-12-03. A snapshot, not live production.
- **[A]** an assumption made by this contract; provisional.
- **[D]** a decision that needs Megactec input. Until made, the contract uses the safe default shown.

Related: `AUTH.md` (sessions, OTP, portal tables), `SAGE_DATABASE.md` (schema), `REQUIREMENTS.md` (priorities).

### Megactec decisions (2026-12-03)
- **Scope.** The customer sees only the status of their repair (`PAT`) and its observations. No equipment history (other repairs on the same equipment), no current account, invoices, quotations or any money values.
- **Statuses.** The draft mapping in §7 is approved.
- **Observations.** The `PAT` observations (`SaleTransaction.Comments`) may be shown to the customer. Extra fields (`TransactionExtraFields`) are internal to Megactec and the brands, never shown.
- **Notifications.** Only when the repair status changes. Email is opt-in: the activation form asks whether the customer wants to be notified about the repair stages and, if yes, asks for their email. Emails are sent from `geral@megactec.pt`.
- **Status history.** The customer sees the status history of the `PAT` (RF26), starting with the initial state at the opening date, plus the observations. Everything else stays hidden because it could harm Megactec: the extra fields exist for the brands (warranty claims).
- **Parts.** The customer may see the parts applied on the `PAT`, without values. Labour, travel, gas charge, miscellaneous article and consumables are not parts (§4.6).
- **Documents.** Only `PAT`. Folhas de Obra (`FO`) are not shown.
- **`TransStatus = 1`.** `PAT` documents with `TransStatus = 1` are hidden (Megactec, 2026-12-04). The meaning of the flag was not stated; the portal treats these documents as nonexistent.
- **Equipment of another customer.** When the equipment on a `PAT` is recorded under a different customer, it is not shown.
- **Process number.** `PAT {série}/{número}`, e.g. `PAT M22/1234`.

---

## 1. Conventions

### 1.1 Transport
- **Origin.** The SPA and `/api` are served from the same origin through a reverse proxy, so CORS is not needed.
- **Format.** JSON in UTF-8. Every `/api` response carries `Cache-Control: no-store`.
- **Session.** The `__Host-mtc_session` cookie (`AUTH.md` §2). No endpoint accepts a token in the URL, a header or `localStorage`.
- **CSRF.** Every `POST` sends a JSON body (even `{}`), the header `X-Portal-Request: 1`, and passes a server-side `Origin` check. Otherwise `403 csrf-rejected`.
- **Read-only towards Sage.** The only writes go to portal-owned storage: accounts, sessions, notification read state, resource references.

### 1.2 Error envelope

```ts
interface ApiError {
  code: ApiErrorCode
  message: string          // pt-PT, safe to display; never contains Sage data, IDs or stack traces
  requestId: string        // correlates with server logs
  fieldErrors?: Record<string, string>   // only for 'validation'
  retryAfterSeconds?: number             // only for 'rate-limited' and 'unavailable'; also the Retry-After header
}

type ApiErrorCode =
  // auth (same values as the frontend's AuthErrorCode, which includes 'account-exists' and 'email-in-use' since 2026-12-07)
  | 'invalid-credentials' | 'invalid-code' | 'code-expired' | 'rate-limited' | 'validation'
  | 'account-exists' | 'email-in-use'
  // shared
  | 'unauthenticated' | 'csrf-rejected' | 'not-found' | 'unavailable' | 'error'
```

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `validation`, `invalid-code`, `code-expired` | Malformed input or rejected OTP. |
| 401 | `unauthenticated` | No session, or expired/revoked. The frontend resets the auth store and redirects to `/entrar?redirect=…` **only for this code**. |
| 401 | `invalid-credentials` | Login failed (lockout looks identical, `AUTH.md` §4). Must not trigger the global redirect. |
| 403 | `csrf-rejected` | CSRF header or `Origin` check failed. 403 is never used for resource ownership. |
| 404 | `not-found` | Missing, another customer's, or malformed ID. **Identical body and status** in all three cases. |
| 409 | `account-exists`, `email-in-use` | Activation conflict; only reachable after a valid OTP. `email-in-use` only when another account holds the email verified (§3). |
| 429 | `rate-limited` | With `Retry-After`. |
| 503 | `unavailable` | Sage adapter unreachable or timed out. Portal-DB-only auth endpoints never return it. |
| 500 | `error` | Unexpected failure; no exception details. |

**Frontend mapping.** `unauthenticated` → `ServiceError('unauthorised')`, `not-found` → `'not-found'`, `unavailable` → `'unavailable'`, everything else → `'error'`.

### 1.3 Opaque resource identifiers
Sage document keys are `(TransSerial, TransDocument, TransDocNumber)`, small and sequential per serial (**[V]** `PAT` serials `M19`, `M21`, `M22`; numbers 1 to ~10,600). `CustomerImputeID` is a sequential `bigint`. Exposing or accepting either would invite enumeration.

- **Storage.** Portal table `PortalResourceRef(PublicId, AccountId, Kind, TransSerial, TransDocument, TransDocNumber, CustomerImputeID, CreatedAt)`, `Kind` ∈ `repair | equipment | quotation | invoice`, unique on `(AccountId, Kind, natural key)`.
- **Format.** 128 random bits, base64url, 22 characters (`^[A-Za-z0-9_-]{22}$`).
- **Issuing.** Lazily, the first time the backend returns that resource to that account.
- **Resolution.** `WHERE PublicId = @id AND AccountId = @sessionAccountId`, then **re-check ownership against Sage live** (§2), since a document can be reassigned after issue. Any failure → `404 not-found`.
- **History event IDs.** `base64url(HMAC-SHA256(serverKey, repairPublicId | DtAlt | HrAlt | OriginalStatusID | NewStatusID | occurrenceIndex))[0..22]`: stable and irreversible. `occurrenceIndex` breaks ties (**[V]** no duplicates in the snapshot, but no unique index guarantees it).
- **Notification IDs.** Random, like `PublicId`.
- **Why a table rather than encryption.** Deterministic encryption (e.g. AES-SIV) breaks bookmarked URLs and notification links on key rotation; a table is simpler to audit and gives notifications a stable reference.
- The opaque ID is defence-in-depth; the ownership checks in §2 are the access control. `displayNumber` may reveal the Sage key to its owner; acceptable because the API never accepts a Sage key as input.

### 1.4 Timestamps
- **Wire format.** Instants are RFC 3339 UTC with `Z`, produced only after converting Sage local time; the backend **never appends `Z` to unconverted values**. Calendar dates are `YYYY-MM-DD`. Unknown or sentinel values → `null`.
- **Sage encoding [V].** `DtAlt`, `CreateDate`, `DCOMP` are `datetime` with a midnight time part. `HrAlt` and `CreateTime` are `float` **fractions of a day** (seconds = value × 86400). Evidence: `HrAlt` spans 1.16·10⁻⁵ (1 s) to 0.99965 (23:59:30); `CreateDate + CreateTime` equals `SystemEntryDate` within 2 minutes for 17,190 of 17,193 `PAT` headers; ordering history by `(DtAlt, HrAlt)` makes the latest `NewStatusID` equal `CurrentStatusID` for 16,689 of 16,692 documents.
- **Source time zone [A].** `Europe/Lisbon` wall-clock time, converted with the IANA tz database; ambiguous October hour → earlier offset; nonexistent March hour → shift forward. (**[V]** only 2 history events fall in the October 01:00–02:00 window.)
- **Display.** The frontend formats in `pt-PT` / `Europe/Lisbon` (`utils/format.ts`).

### 1.5 Pagination and sorting
- List endpoints take `?limit=` (default 50, max 100) and `?cursor=`, and return `{ items: T[], nextCursor: string | null }`.
- Cursors are opaque, HMAC-signed and bound to the account; a tampered or foreign cursor → `400 validation`.
- **[V]** The largest customer has 85 `PAT` documents (average 1.7). For P0 the HTTP adapter can fetch all pages and keep `RepairService.list(): Promise<RepairSummary[]>`.

---

## 2. Customer scope and isolation (all data endpoints)

1. **Deriving the customer.** Session → `PortalAccount.Id` → `PortalAccount.SageCustomerId` (`C`, portal storage) → `Customer.PartyID` where `Customer.CustomerID = C` (`P`) **[V]**. **No endpoint accepts a customer, party or Sage document ID as input.**
2. **Repair visibility.** Visible iff `SaleTransaction.TransDocument = 'PAT'`, `COALESCE(SaleTransaction.TransStatus, 0) <> 1` (Megactec, 2026-12-04; §4.5; treating `NULL` as visible is **[A]**, since the column's type and nullability were not verified) and `SaleTransaction.PartyID = P`. **[V]** every `PAT` `PartyID` matches exactly one `Customer` (17,193/17,193) and `Customer.PartyID` is unique. Access is **never** granted through `BillToPartyID` (differs from `PartyID` on every `PAT`, 0 on 5,385), `SaleTransactionParty`, `CustomerImpute.DefaultBillToCustomerID`, or `CustomerImpute.CustomerID` alone.
3. **Equipment embedded in a repair.** Shown only if `SaleTransaction.CustomerImputeID <> 0` **and** `CustomerImpute.CustomerID = C`; otherwise `equipment: null`. **[V]** 172 `PAT` documents have `CustomerImputeID = 0`; 174 reference equipment recorded under another customer. Megactec decided (2026-12-03) these are not shown.
4. **Equipment list.** Equipment `E` is visible iff `CustomerImpute.CustomerID = C` **and** at least one repair visible under rule 2 references `E`. **[V]** 21 equipment records are referenced by `PAT` documents of more than one customer, so counts and related repairs are always filtered by rule 2.
5. **Per-request re-check.** Every detail lookup resolves the `PublicId` for the account, loads the header by its full key and re-applies rule 2 live. Mismatch → 404.
6. **Notifications** are filtered by `AccountId` in portal storage **and** by the linked repair still being visible under rule 2 (see §6: the poller marks a snapshot as gone when its document leaves the visible set, e.g. `TransStatus` becomes 1 or `PartyID` changes; the list and unread count leave out notifications for gone snapshots). Opening the linked repair goes through rule 5.
7. **Required tests** (two synthetic customers A and B): A requesting B's repair or notification ID, or a forged/malformed ID → 404 with identical bodies; no session → 401; a static check that no route reads a customer ID from path, query or body; document/equipment owner mismatch → `equipment: null`.

---

## 3. Authentication (P0)

Flows, rate limits and storage are as in `AUTH.md`; this section fixes the wire shapes.

```ts
interface AuthUser {
  id: string             // PortalAccount.Id (opaque); NEVER the Sage CustomerID
  displayName: string    // Customer.OrganizationName [V column]; fallback 'Cliente'
  maskedPhone: string    // from PortalAccount.PhoneE164, e.g. '+351 91• ••• 678'
  email: string | null   // PortalAccount.Email; null when the customer did not opt in to email notifications
  emailVerified: boolean // NEW: PortalAccount.EmailVerifiedAt != null (gates email notifications)
  isDemo: false          // always false from the real API
}

interface PhoneCodeRequest { phone: string }  // raw input; backend normalises to E.164
interface PhoneCodeAccepted {                 // identical whether or not the phone matches
  message: string                             // generic pt-PT text
  maskedPhone: string                         // masked from the *submitted* number, never from Sage
  resendAfterSeconds: number                  // constant (60)
}
```

| Endpoint | Auth | Request | 2xx response | Errors |
|---|---|---|---|---|
| `GET /api/auth/session` | optional | — | `200 { user: AuthUser \| null }`; slides the idle timeout | 500 |
| `POST /api/auth/login` | guest | `{ identifier, password }` (phone, or the account's verified email; contains `@` → email) | `200 { user }` + `Set-Cookie` with a new session ID | 400 `validation`, 401 `invalid-credentials` (incl. lockout), 429 |
| `POST /api/auth/activation/code` | guest | `PhoneCodeRequest` | `200 PhoneCodeAccepted` | 400 `validation` (format only), 429 |
| `POST /api/auth/activation/complete` | guest | `{ phone, code, password, notificationEmail: string \| null }` (`null` = no email notifications) | `201 { user }` + `Set-Cookie` | 400 `validation`/`invalid-code`/`code-expired`, 409 `account-exists`/`email-in-use`, 429, 503 |
| `POST /api/auth/logout` | optional | `{}` | `204`; idempotent, clears the cookie | 403 `csrf-rejected` |

**Non-enumeration rules:**
- Rate-limit counters for `/code` are keyed on the submitted phone and IP regardless of match, so a 429 reveals nothing.
- Codes are sent asynchronously through a queue, so response time does not depend on a match.
- Login with no matching account still runs a dummy hash check (`AUTH.md` §4).
- `demoCodeHint` is **never** part of the HTTP contract; it stays in the mock.
- Login by phone requires `PortalAccount.PhoneE164` to be unique among active accounts (unique filtered index). If two accounts ever match, phone login fails.

**Email is optional.** Phone + password is the login every account has. An email exists only if the customer opted in to email notifications at activation; it is unique among **verified** emails (unique filtered index on the normalised, lower-cased email `WHERE EmailVerifiedAt IS NOT NULL`), so several accounts may hold the same address while it is unverified. When an email is given, the backend sends a verification link (P0, see §6). Only a **verified** email can be used to log in or receives notifications. An unverified email does not block other accounts: `email-in-use` is returned only when **another account holds the address verified**. When an account verifies an address, the backend, in the same transaction, clears that address (and invalidates its pending verification token) on every other account holding it unverified. Otherwise anyone could occupy another person's address by activating with it. The login identifier is treated as an email if it contains `@` and as a phone otherwise, never both.

**Email verification endpoints (P0).** `POST /api/me/email/verification` (`{}` → `202`, resends the link); `POST /api/me/email/verify` (`{ token }` → `204`). Single-use token, HMAC stored, 24 h expiry. `notificationEmail: ""` at activation is `400 validation`, not an opt-out; opting out is `null`.

P0 needs no separate profile endpoint: the dashboard and layout use only `AuthUser`. Contact details (RF46–47) are P1.

---

## 4. Repairs (P0)

### 4.1 Wire types

```ts
type StatusTone = 'neutral' | 'info' | 'warning' | 'success'

interface RepairStatus {
  key: string        // portal key from PortalStatusMap (§7); 'unknown' if unmapped
  label: string      // pt-PT customer label
  tone: StatusTone
}

interface Equipment {
  id: string                    // PublicId (Kind='equipment'), NOT CustomerImputeID
  name: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  underWarranty: boolean | null // always null in P0 (§4.3)
  purchaseDate: string | null   // 'YYYY-MM-DD'
}

interface RepairSummary {
  id: string                    // PublicId (Kind='repair')
  displayNumber: string
  documentType: 'PAT'           // P0 serves PAT only (§4.5)
  equipment: Equipment | null   // null when absent or not authorised (§2 rule 3)
  status: RepairStatus
  isClosed: boolean
  openedAt: string | null
  updatedAt: string | null
}

interface RepairStatusEvent {
  id: string
  status: RepairStatus
  changedAt: string | null
}

interface RepairDetail extends RepairSummary {
  problemDescription: string | null
  statusHistory: RepairStatusEvent[]  // always present; may be []
}
```

### 4.2 Endpoints

| Endpoint | Auth | Query / params | 2xx response | Errors |
|---|---|---|---|---|
| `GET /api/repairs` | session | `state=open\|closed\|all` (default `all`), `sort=updatedAt:desc\|openedAt:desc` (default `updatedAt:desc`), `limit`, `cursor` | `200 { items: RepairSummary[], nextCursor, counts: { open, closed } }` | 400, 401, 503 |
| `GET /api/repairs/{id}` | session | `id` = `PublicId` | `200 RepairDetail` | 401, 404 (missing/foreign/malformed, identical), 503 |

`counts` lets the dashboard show totals without loading every page. Ties are broken by `openedAt` desc, then `id`.

### 4.3 Field → source mapping

| Field | Source | Rule | Evidence |
|---|---|---|---|
| `id` | `PortalResourceRef` → `(TransSerial, TransDocument, TransDocNumber)` | §1.3 | [V] PK `SaleTransaction_PK_Ser_Doc_Num` |
| `displayNumber` | `TransDocument`, `TransSerial`, `TransDocNumber` | `PAT {TransSerial}/{TransDocNumber}`, e.g. `PAT M22/1234` | columns [V]; format confirmed by Megactec |
| `documentType` | `SaleTransaction.TransDocument` | Must be `'PAT'` | [V] |
| `equipment` | `SaleTransaction.CustomerImputeID` → `CustomerImpute` | `null` if 0 or owner ≠ `C` | [V]; policy [D] |
| `equipment.name` | `CustomerImpute.Description` | Trim; blank → `'Equipamento'` | [V] `nvarchar NOT NULL` |
| `equipment.brand` / `model` / `serialNumber` | `UserDefinedImpute.MARCA` / `MODELO` / `SN` | Empty or missing row → `null` | [V] `nvarchar(30) NOT NULL`; 390 empty `MARCA`, 3,175 empty `SN` |
| `equipment.purchaseDate` | `UserDefinedImpute.DCOMP` | Date part only; before 1990-01-01 (sentinel `1900-01-01`) → `null` | [V] 7,837 of 15,012 are the sentinel; meaning [A] |
| `equipment.underWarranty` | `UserDefinedImpute.GARANTIA` | **Always `null` in P0**: `bit NOT NULL` cannot express "unknown", and current vs original warranty is undecided | [V] type; meaning [D] |
| `status` | `SaleTransaction.CurrentStatusID` → `PortalStatusMap` | Empty/unmapped → `key:'unknown'` | [V] 4 `PAT` have an empty status |
| `isClosed` | `PortalStatusMap.IsClosed` | | [D] |
| `openedAt` | `SaleTransaction.SystemEntryDate`, converted per §1.4 | | [V]; choice [D] |
| `updatedAt` | Latest `changedAt` in the returned `statusHistory`; fallback `openedAt` | Deliberately **not** header `DtAlt`/`HrAlt`, which internal edits also bump | [A][D] |
| `problemDescription` | `SaleTransaction.Comments` (the `PAT` "Observações") | Trimmed, control characters removed, capped in length; empty → `null`. No content filtering. Shown to the customer as "Observações". Backend policy flag `ShowPatObservations` (default on) turns it off without a deploy, returning `null` | [V] column; visibility approved by Megactec 2026-12-03 |
| `statusHistory[]` | `TransactionStatusFlowHistory` on the full document key | §4.4 | [V] |

### 4.4 Status history (RF26)
1. Select rows on all three key columns; order by `DtAlt`, `HrAlt`, `NewStatusID` ascending.
2. Each row → `{ id: §1.3, status: map(NewStatusID), changedAt: DtAlt + HrAlt (§1.4) }`.
3. **Collapse [A][D].** Drop a row whose mapped `status.key` equals the previous kept event's key. (**[V]** 536 rows have `OriginalStatusID = NewStatusID`, and several internal sub-states, e.g. the Viseu workshop variants, map to one customer label.)
4. Return events newest first, as the current fixtures and UI expect.
5. **Initial event (Megactec, 2026-12-03).** No row has an empty `OriginalStatusID` **[V]**, so the backend adds one initial event: `status = map(first row's OriginalStatusID)` (`A RECEBER` → "Pedido registado" for 13,590 of 16,692 documents **[V]**), `changedAt = openedAt`, id from the same HMAC with `occurrenceIndex = 'initial'`. It is added before the collapse in step 3, so an immediate change between two states with the same label does not show twice.
6. **[V]** 501 `PAT` documents have no history rows → a single event with the header's current status at `openedAt`.
7. **Never exposed:** `Comments`, `OriginalTrans*`, `DestinTrans*`, `UserAlt`, `WorkstationID`, `SessionID`, raw `OriginalStatusID`/`NewStatusID`.

### 4.5 Document types in P0
Only `PAT`. **[V]** Of 615 `FO` (Folha de Obra) documents, 590 have an empty `CurrentStatusID`, none have history, 489 have no equipment, and most `FO` lines do not originate from a `PAT`. Serving `FO` would produce empty or duplicate "processes". Megactec decided (2026-12-03) that `FO` is not shown.

**[V]** 423 `PAT` headers have `TransStatus = 1`, 157 of them still `A RECEBER`. Megactec decided (2026-12-04) that they are hidden, so rule 2 of §2 excludes them everywhere: list, `counts`, detail (404, identical to a foreign ID) and notifications. A document whose `TransStatus` becomes 1 after the customer saw it disappears from the list, and the snapshot poller creates no notification for it. The flag's meaning was not stated; if Megactec later explains it, revisit this rule.

### 4.6 Parts applied (P1)
Megactec allows showing the parts applied on the `PAT`, without values (2026-12-03).

```ts
// added to RepairDetail
parts: { description: string; quantity: number }[]   // [] when none
```

**Source.** `SaleTransactionDetails` lines of the `PAT` (full document key), joined to `ItemNames` on `ItemID` **[V]** (one row per item: 18,837 rows, 18,837 items).

**Rules.**
1. **Excluded references (Megactec, 2026-12-05/07): not parts.** `E001` mão de obra, `E002` deslocação, `E0003` carga de gás, `EDV01` artigo diverso, `MTD01` consumíveis. **[V]** all five exist on `PAT` lines (16,441 / 1,904 / 346 / 369 / 150 lines). Kept in a portal table `PortalExcludedItem(ItemID)` so Megactec can add a reference without a deploy.
2. **Lines without an item are dropped.** **[V]** 11 `PAT` lines have `ItemType = -1` and no matching item.
3. **`description` = `ItemNames.Description`, never the line's `Description`.** Megactec stated the line text is always the article name, but **[V]** 308 of the 12,314 remaining lines differ from the article name, so the line text can be hand-edited. Using the article name keeps any hand-typed text away from the customer. Megactec agreed with this rule (2026-12-07). The article names are suitable to show to the customer [D] (development team's knowledge, 2026-12-07; not a formal Megactec answer).
4. **`quantity` = `SaleTransactionDetails.Quantity`** **[V column]**. Lines of the same `ItemID` are summed; a total ≤ 0 is dropped [D]. **[V]** (2026-12-07) none of the 12,303 part lines left after rules 1 and 2 has a fractional or non-positive quantity; all are between 1 and 10, and `UnitOfSaleID` is `UNI` on 12,302 of them (`A` on 1). The portal therefore shows a whole number and no unit; the unit is not returned.
5. **Never returned:** any price, cost, discount, tax or total column, `ItemID`, warehouse, lot or serial data.

**Open `PAT`: planned and/or applied [D].** The lines of a `PAT` that is still open can be parts already applied, parts only planned, or both; Sage data inspected so far does not tell them apart (development team's knowledge, 2026-12-07; not a formal Megactec answer). Customer-facing text must not state that the parts of an open repair were applied. The current page title "Peças aplicadas" does, on open repairs; its wording is still to be decided.

`ItemType = 1` matches exactly the `E001` lines **[V]** (16,441), but the exclusion uses the reference list, not `ItemType`, because the other four references have `ItemType = 0`.

---

## 5. Equipment (embedded only)

There is **no equipment endpoint**. Equipment appears only inside a repair (§4.1, §2 rule 3). Megactec decided (2026-12-03) that customers do not see equipment history, so a list of equipment with repair counts, and RF33 (previous repairs of the same equipment), are out of scope. §2 rule 4 is kept only as the rule to apply if that ever changes.

---

## 6. Notifications (P0 UI; email depends on email verification)

Notifications are **portal-owned**. Sage provides no notification or event source; webhooks or change feeds are not verified.

**Generation [A].**
- A backend worker polls `CurrentStatusID` through the adapter for customers with a portal account, only for documents visible under §2 rule 2, and compares it with `RepairStatusSnapshot(AccountId, RepairRefId, LastSageStatusID, LastPortalKey, SeenAt)`.
- It creates a notification only when the **mapped portal key** changes and `PortalStatusMap.Notify = 1`. Megactec decided that every status change notifies, so `Notify = 1` on every row; the column stays so a status can be silenced later without code changes.
- The first sync after activation records a baseline and creates no notifications.
- When a document leaves the visible set, its snapshot is marked gone; it creates no notification, and existing notifications for it are left out of the list and unread count (§2 rule 6).
- Deduplication key `(AccountId, RepairRefId, NewPortalKey, changedAt-or-detectedAt)`, unique index.

```ts
interface PortalNotification {
  id: string
  type: 'repair-status-changed'   // extensible union
  repairId: string                // PublicId; opening it re-checks ownership
  repairDisplayNumber: string     // snapshot at creation
  status: RepairStatus            // snapshot at creation
  occurredAt: string | null       // status event time if known, else detection time
  createdAt: string
  readAt: string | null
}
```

| Endpoint | Auth | Request / query | 2xx response | Errors |
|---|---|---|---|---|
| `GET /api/notifications` | session | `unread=true\|false`, `limit`, `cursor`; `createdAt` desc | `200 { items: PortalNotification[], nextCursor, unreadCount }` | 401 |
| `GET /api/notifications/unread-count` | session | — | `200 { unreadCount }` (navigation badge) | 401 |
| `POST /api/notifications/read` | session | `{ ids: string[] }` (max 100) or `{ all: true }` | `200 { updated }`; unknown or foreign IDs are silently ignored | 400, 401, 403 |

Customer-facing text is composed in the frontend from `type` and `status.label`; no free text and no Sage text is stored.

**Email (RF41).** Opt-in at activation (§3), sent from `geral@megactec.pt` through Megactec's mail server (SMTP credentials live only in the backend's secret configuration, never in the repository). Sent by the backend only when the account has an email and `emailVerified` is true (`AUTH.md` §9). Email verification is therefore P0. It carries the `displayNumber`, the status label and a link to `/reparacoes/{id}`, nothing else. Delivery state stays internal. Until a provider is configured, the backend must not send email or claim it did; any demo must be visibly labelled.

---

## 7. Status mapping (backend-owned)

Portal table `PortalStatusMap(SageStatusID PK nvarchar(20), PortalKey, LabelPt, Tone, IsClosed bit, Notify bit, ReviewedBy, ReviewedAt)`.

- Seeded from the 27 rows of `TransactionStatus` **[V]**.
- Rows with `ReviewedAt IS NULL` are drafts; a deployment that serves drafts must show a demo/validation banner.
- Unmapped or empty `StatusID` → `{ key:'unknown', label:'Estado em atualização', tone:'neutral' }`, `isClosed:false`, and a logged warning.
- Raw `StatusID` and `Description` are never sent to the client.

**Approved by Megactec on 2026-12-03** (labels, tones and closure). The `StatusID` values are [V]. Every row has `Notify = 1`.

| `StatusID` [V] | `PortalKey` | Label (pt-PT) | Tone | `IsClosed` |
|---|---|---|---|---|
| `A RECEBER`, `RECEBER P.MARC` | `registered` | Pedido registado | neutral | 0 |
| `02 TECNICO MARCADA` | `visit_scheduled` | Visita técnica agendada | info | 0 |
| `08 OFICINA`, `09 OFICINA VISEU`, `06 EQUIP.TESTE OFICI`, `07 EQ.TST. OF. VISEU` | `in_workshop` | Em reparação | info | 0 |
| `05 EQUIP.TESTE CLIEN` | `testing_at_customer` | Em teste | info | 0 |
| `04 AGUARDA MATERIAL`, `10 OFICINA AGRD. MAT`, `11 OF.VISEU AG.MAT.` | `awaiting_parts` | A aguardar material | warning | 0 |
| `03 ORCAMENTO EXTERNO`, `14 OFICINA ORCAMENT`, `16 OF. VISEU ORCAMEN`, `21 ACEITACAO ORC` | `quoting` | Em orçamentação | info | 0 |
| `24 AG. RESP. CLIENTE`, `15 OF.AGRD.RESP. CLI`, `17 OF.VISEU AG.R.CLI` | `awaiting_customer` | A aguardar a sua resposta | warning | 0 |
| `22 CLIENTE INCONTAC` | `awaiting_customer` | A aguardar contacto | warning | 0 |
| `26 CLIENTE N.PODE` | `awaiting_customer` | A aguardar disponibilidade | warning | 0 |
| `25 AG. RESP. MARCA`, `12 OF. AG.RESP. M.`, `13 OF. VISEU AG.R.M.` | `awaiting_brand` | A aguardar resposta do fabricante | warning | 0 |
| `23 RECLAMACAO` | `under_review` | Em análise | info | 0 |
| `19 PRONTO` | `ready` | Pronto | success | **0** (ready is not delivered) |
| `20 ENTREGUE/CONCLUID` | `completed` | Concluído | success | 1 |
| `18 NULO/CLIENTE DES` | `cancelled` | Cancelado | neutral | 1 |

**[V]** `A RECEBER` is an entry state, not "ready": it is the origin of 19,923 transitions (16,220 to `02 TECNICO MARCADA`) and the first `OriginalStatusID` for 13,590 documents.

---

## 8. Never exposed (enforced by allow-list DTO builders)

- **Sage identifiers:** `CustomerID`, `PartyID`, `CustomerImputeID`, raw `StatusID`s, `UserAlt`, `WorkstationID`, `SessionID`; raw `TransSerial`/`TransDocNumber` are never accepted as input.
- **Extra fields:** every `TransactionExtraFields` value (IDs 1–14), including 6 `ESTADO | PRIVADO`, 7 `TECNICO`, 10 `CODIGO AVARIA`, 11 `Trabalho Realizado`, 12 `Comentário`, 13–14 `COD AV/AB FG`.
- **Free text:** `TransactionStatusFlowHistory.Comments`, `CustomerImpute.Comments`. `SaleTransaction.Comments` only behind the §4.3 flag.
- **Other equipment fields:** `UserDefinedImpute.DOCOMP` (purchase document), `LOJ`, `CodINDUSTRIAL`.
- **Costs and prices:** `CustomerImpute.Work*` and every amount, cost, price or discount column on `SaleTransaction` and `SaleTransactionDetails` (incl. `ItemLastCost*`, `ItemAverage*`, `TotalOtherCostAmount`). P0 returns no money values.
- **Other customers' data**, including their repairs on shared equipment, and billing-party data (`BillToPartyID`, `SaleTransactionParty`).
- **Contact data:** Sage email or phone values, apart from the account's own masked phone.
- **Errors and logs:** errors never include Sage values; logs never include OTP codes, passwords or Sage free text.

---

## 9. Storage ownership

| Data | Owner |
|---|---|
| Accounts, binding to `SageCustomerId`, sessions, OTP challenges, auth events (`AUTH.md` §3) | Portal DB |
| `PortalResourceRef`, `PortalStatusMap`, `RepairStatusSnapshot`, `PortalNotification`, email delivery log, policy flags | Portal DB |
| Customer name, repairs, equipment, statuses, history, quotations, invoices | Sage, read live through the adapter and never copied wholesale (the snapshot table holds only status keys) |

---

## 10. P1 (provisional; not to be implemented before validation)

**Out of scope (Megactec, 2026-12-03):** quotations (RF34–36), invoices and documents (RF37–39), current account, any money values, warranty display and equipment history (RF32–33). The notes on them below are kept only as schema evidence.

- **Account recovery (RF04).** `POST /api/auth/recovery/code` (`PhoneCodeRequest` → `200 PhoneCodeAccepted`); `POST /api/auth/recovery/complete` (`{ phone, code, newPassword }` → `204`, revokes all sessions, does not log in). Errors as activation minus the 409s. Eligibility in `AUTH.md` §4.
- **Quotations (RF34–36).** `GET /api/quotations`, `GET /api/quotations/{id}`. Visibility `TransDocument = 'ORC'` and `PartyID = P`. Linking to a repair via `SaleTransactionDetails.OriginTrans*`/`DestinationTrans*` **[V columns]**; **[V]** only 55 `PAT` lines have destination `ORC`; grouping [D]. Read-only, no accept/reject.
- **Invoices (RF37–38).** `GET /api/invoices`, `GET /api/invoices/{id}` for `TransDocument IN ('FAC','FR')` and `PartyID = P`. **[V]** `NC` (credit notes) exist; shown or not is [D]. **[V]** `PAT` origins appear on 18,442 `FAC` lines and 9,097 `FR` lines.
- **Money (quotations and invoices).** Candidate columns **[V]**: `SaleTransaction.TotalNetAmount`, `TotalTaxAmount`, `TotalAmount`; line `Description`, `Quantity`, `TotalAmount`. Which total is customer-facing is not validated. Sent as 2-decimal strings plus a currency code.
- **Documents/PDFs.** `GET /api/{quotations|invoices}/{id}/document` not designed; **[V]** `CDOC_DocStoreItems` has 11 rows and no proven linkage.
- **Contact details (RF46–47).** Static Megactec configuration, not Sage.

---

## 11. Verified facts relied on (2026-12-03, restored `MEGA`)

- `SaleTransaction` PK is `(TransSerial, TransDocument, TransDocNumber)`; `PAT` uses 3 serials with numbering restarting per serial.
- Every `PAT` `PartyID` maps to exactly one `Customer`; `Customer.PartyID` is unique.
- `TransactionStatus` has 27 rows; `StatusID` is `nvarchar(20)`. `PAT` current statuses are dominated by `20 ENTREGUE/CONCLUID` (13,215) and `18 NULO/CLIENTE DES` (1,480).
- History: only a non-unique index on the document key; no exact duplicates or same-second collisions per document; 536 self-transitions; 16,692 of 17,193 `PAT` documents have history; the latest event matches `CurrentStatusID` in all but 3.
- `HrAlt` and `CreateTime` are fractions of a day; `SystemEntryDate` carries a time, `CreateDate` and `DtAlt` do not.
- `UserDefinedImpute` text columns are `NOT NULL` (empty = missing); `GARANTIA` is `bit NOT NULL`; `DCOMP` uses sentinel `1900-01-01`; there is no `UserDefinedImpute.Description`.
- 172 `PAT` without equipment; 174 with document customer ≠ equipment customer; 21 equipment records shared across customers.
- `FO`: mostly no status, no history, no equipment.
- `ConfExtraFields` defines IDs 1–14 (§8).

## 12. Assumptions (to confirm)

1. Sage times are `Europe/Lisbon` wall-clock time.
2. `SystemEntryDate` is the customer-meaningful "opened" date.
3. `updatedAt` means the latest customer-visible status change.
4. The draft mapping in §7, including collapsing internal sub-states.
5. Polling the adapter is an acceptable notification source.
6. `displayNumber` format `PAT {serial}/{number}`.
7. `DCOMP` is the purchase date.
8. The 50c-API adapter can return these fields with the same semantics as the tables (only the methods named in `ARCHITECTURE.md` are verified).

## 13. Open questions for Megactec

Answered on 2026-12-03: status labels and closure (§7), observations (§4.3), notification trigger and email opt-in (§3, §6), invoices and values (out of scope).

Answered on 2026-12-03 (second round): equipment of another customer (hidden), `FO` (not shown), process number format, initial state in the timeline (yes), email sender (`geral@megactec.pt`), status history kept, parts allowed without values.

Answered on 2026-12-04: `PAT` documents with `TransStatus = 1` are hidden (meaning of the flag not stated).

Answered on 2026-12-05/07: the references that are not parts (§4.6).

Settled without asking Megactec, on 2026-12-07 (§4.6): part quantities are whole numbers in a single unit (verified in the restored `MEGA`); article names are suitable for the customer, and the lines of an open `PAT` are planned and/or applied parts (both from the development team's knowledge).

Still open: none for Megactec. Internal: the wording of the parts section for an open repair (§4.6).
