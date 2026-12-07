# Sage database guide for agents

## Evidence and scope

Inspected on **2026-11-05** using read-only schema queries, aggregate counts and existing view definitions against restored SQL Server backups:

- **`MEGA`**: 464 user tables; contains the business records relevant to this portal. All tables below are in schema **`dbo`**.
- **`ReportViewsData`**: 47 user tables; reporting definitions, layouts and configuration. Start integration investigation with `MEGA`.
- The previously inspected `DWConfiguration` database contained infrastructure/configuration tables. It is not the source for the mappings below.

Counts describe this backup snapshot, not live production. Schema observations do not establish a supported production integration method, public-data policy or working backend. The frontend still uses synthetic data through `megactec-portal/src/services/mock/`.

On the machine used for inspection, local setup is documented in `../megactec-db/SQLSERVER.md` (relative to repository root). The database runs in the rootless Podman container `megactec-sqlserver`. That sibling directory is machine-specific and is not a project dependency. Keep credentials, backups and customer records outside this repository; use synthetic fixtures.

## 1. Core tables, in implementation order

| Table | Verified role and useful fields |
| --- | --- |
| **`SaleTransaction`** | Document headers. **17,193** rows have `TransDocument = 'PAT'`, defined as **Pedido Assistencia Tecnica**. Relevant fields: `TransSerial`, `TransDocument`, `TransDocNumber`, `PartyID`, `CustomerImputeID`, `CurrentStatusID`, `CreateDate`, `SystemEntryDate`, `DtAlt`, `HrAlt`, `Comments`. This is the starting point for repair queries. |
| **`Customer`** | **12,471** customers. `CustomerID` is the primary key; `PartyID` connects party-based records. Includes `OrganizationName`, `EmailAddress`, telephone fields and `LastUpdated`. The portal account must have a verified association to one Sage customer. |
| **`CustomerImpute`** | **15,016** customer equipment records in this installation, all with `CustomerImputeType = 3`. Primary key: `CustomerImputeID`; customer FK: `CustomerID`. Includes `Description`, `DefaultBillToCustomerID`, `Discontinued`, `DtAlt`, `HrAlt`. Treat the equipment interpretation as installation-specific. |
| **`UserDefinedImpute`** | Custom equipment fields, keyed by `CustomerImputeID`: **`MARCA`, `MODELO`, `SN`, `CodINDUSTRIAL`, `GARANTIA`, `DCOMP`, `DOCOMP`, `LOJ`**. The existing `RedTekaReport` view explicitly uses these for brand, model, serial, industrial code and purchase information. |
| **`TransactionStatus`** | **27** configured statuses. Primary key: `StatusID`; label: `Description`. Join `SaleTransaction.CurrentStatusID` to `StatusID`. IDs are strings, sometimes truncated, not numeric enums. |
| **`TransactionStatusFlowHistory`** | **73,215** transition records, all for `PAT`; all match existing document headers. Fields include document key, `OriginalStatusID`, `NewStatusID`, `DtAlt`, `HrAlt`, `Comments` and original/destination document references. This provides real source data for RF26 status history. |
| **`TransactionExtraFields`** | Per-document custom values. Uses the document key plus `ExtraFieldID`, with typed values in `TextAnswer`, `NumberAnswer`, `DateAnswer`, `BooleanAnswer`, `MemoAnswer`. All **68,285** rows in this snapshot belong to `PAT`. |
| **`ConfExtraFields`** | Custom-field definitions: `ExtraFieldID`, `Description`, `AplyToTable` and type flags. Use definitions to interpret values; do not infer meanings from an ID alone. |

## 2. Keys, joins and ownership

Document identity is the complete composite key:

```text
(TransSerial, TransDocument, TransDocNumber)
```

Use all three columns when joining headers, details, custom fields and history. `TransDocNumber` alone is not globally unique. Preserve the full identity in backend resource identifiers even if the UI displays a shorter process number.

Verified relationships / observed join paths:

```text
Customer.CustomerID = CustomerImpute.CustomerID                 [declared FK]
Customer.PartyID = SaleTransaction.PartyID                      [existing view]
SaleTransaction.CustomerImputeID = CustomerImpute.CustomerImputeID
CustomerImpute.CustomerImputeID = UserDefinedImpute.CustomerImputeID
SaleTransaction.CurrentStatusID = TransactionStatus.StatusID
TransactionExtraFields.ExtraFieldID = ConfExtraFields.ExtraFieldID [declared FK]

SaleTransaction -- full document key --> SaleTransactionDetails [declared FK]
SaleTransaction -- full document key --> TransactionExtraFields
SaleTransaction -- full document key --> TransactionStatusFlowHistory
```

Not every observed relationship has a declared foreign key. `CustomerID` and `PartyID` happen to be equal for every customer in this snapshot, but they have different roles; do not encode that equality as a domain rule. `Customer.PartyID = SaleTransaction.PartyID` is used in the existing `RedTekaReport` view.

### Observed ownership and completeness issues

- Of 17,193 `PAT` documents, **17,021** match a `CustomerImpute` record; **172** do not.
- Of those with equipment, **174** have a document customer different from the equipment's recorded customer.
- All `CustomerImpute` records match a customer; **15,007** also match `UserDefinedImpute`. Equipment details are incomplete: brand on 14,617, model on 13,367 and serial on 11,837 equipment records.
- `BillToPartyID`, `DefaultBillToCustomerID` and `SaleTransactionParty` introduce billing relationships that must not automatically grant portal access.

The backend must derive the customer scope from the authenticated account and authorise documents and equipment explicitly. Resolve the observed ownership mismatches with Megactec before relying on an equipment-to-customer join for access. Handle missing equipment/custom fields as unavailable data rather than dropping the entire repair.

## 3. Repair states, history and dates

Examples of exact configured values (a subset, not a complete mapping):

| `StatusID` | `Description` |
| --- | --- |
| `04 AGUARDA MATERIAL` | AGUARDA MATERIAL |
| `08 OFICINA` | OFICINA |
| `18 NULO/CLIENTE DES` | NULO / CLIENTE DESISTIU |
| `19 PRONTO` | PRONTO |
| `20 ENTREGUE/CONCLUID` | ENTREGUE / CONCLUIDO |
| `24 AG. RESP. CLIENTE` | AGUARDA RESPOSTA CLIENTE |
| `A RECEBER` | A RECEBER |

- Read the current state from `SaleTransaction.CurrentStatusID`; use history for the timeline. Four `PAT` headers have an empty status ID, so missing-state handling is needed.
- **`TransactionStatusFlow`** contains configured transitions, document types and actions. It is configuration, not the event history.
- Portal-friendly labels, colour tones and `isClosed` still require a validated mapping. Do not equate `PRONTO` with delivered/closed or treat cancellation as successful completion without confirmation.
- `TransStatus`, `LogicStatus`, `StatusFlags` and `TransactionConverted` also exist on headers; their meaning was not established by this inspection. They are not substitutes for `CurrentStatusID`. Megactec decided (2026-12-04) that `PAT` documents with `TransStatus = 1` (423 in the backup) are hidden from the portal, without stating what the flag means.
- All history rows have a non-null `DtAlt`, but its time component is midnight; all have a separate nonzero `HrAlt`. **Validate the encoding of `HrAlt` and the source timezone before constructing timestamps.** Do not append `Z` to unconverted local dates.
- No primary/unique index was found on `TransactionStatusFlowHistory`. Do not assume one event per date or a unique `(document, date, status)` key. Stable ordering and notification deduplication need a deliberate backend design.
- The meanings of opening date and last relevant update remain to be agreed. Candidates include `CreateDate`, `SystemEntryDate`, header modification fields and status-event dates. The existing `RedTekaReport` uses `SystemEntryDate` as receipt date.

## 4. Custom fields and customer-visible text

Relevant definitions observed in this installation:

| `ExtraFieldID` | Configured description | Relevance |
| --- | --- | --- |
| 1 | AGENDAMENTO | Scheduling date. |
| 4 | DATA DE CONCLUSAO | Completion date; `RedTekaReport` reads `DateAnswer`. |
| 6 | ESTADO \| PRIVADO | **Explicitly private; exclude from portal responses.** |
| 7 | TECNICO | Internal technician information. |
| 10 | CODIGO AVARIA | Fault code. |
| 11 | Trabalho Realizado | Work performed; `RedTekaReport` reads `MemoAnswer`. Customer visibility is unconfirmed. |
| 12 | Comentário | Comments; `RedTekaReport` reads `MemoAnswer`. Internal: Megactec decided all extra fields are for Megactec and the brands only (2026-12-03). |

`RedTekaReport` uses `SaleTransaction.Comments` as `sintoma` (reported symptom), making it a candidate for `problemDescription`. On 2026-12-03 Megactec approved showing these `PAT` observations to the customer. Every other free text (equipment records, history `Comments`, extra fields) stays internal. `problemDescription` is nullable; there is no separate public-notes field.

## 5. Supporting tables and later features

| Table(s) | Use |
| --- | --- |
| **`SaleTransactionDetails`** | Document lines: parts/services, descriptions, quantities and prices. Primary key adds `LineItemID`, `LineItemSubID` to the document key. `OriginTrans*`, `DestinationTrans*` and corresponding line references provide document lineage. Internal cost columns must be excluded from customer DTOs. |
| **`Documents`, `DocumentsName`** | Document-type configuration and translated labels; join `SaleTransaction.TransDocument` to `TransDocumentID`. Filter `DocumentsName.LanguageID` to the intended language to avoid duplicate headers. |
| **`ConfExtraFieldsDocuments`** | Configuration associating extra fields with document types. |
| **`PartyAddress`, `Person`, `EmailAddress`, `Telephone`** | Additional addresses and contacts through party/person identifiers. `Customer` also has direct contact fields. Email/phone matching alone does not verify account ownership. |
| **`Item`, `ItemNames`** | Article catalogue for document lines (parts/services). Customer appliance identification comes from the impute tables above. |
| **`SaleTransactionParty`** | Additional bill-to information; relevant when resolving billing versus equipment/document ownership. |
| **`CDOC_DocStoreItems`** | Candidate document-storage source, with 11 records in this snapshot. Availability of customer PDFs and their reliable linkage to repairs/invoices has not been established. |

Other document types in `SaleTransaction`:

| Code | Configured description | Snapshot count |
| --- | --- | ---: |
| `ORC` | Orçamento | 4,368 |
| `FAC` | Fatura | 4,194 |
| `FR` | Fatura-Recibo | 3,622 |
| `NE` | Nota de Encomenda | 10,372 |
| `MR` | Material Recebido | 8,986 |
| `FO` | FOLHA DE OBRA | 615 |

Quotation/invoice headers and lines therefore use the same tables as repairs. Origin/destination references on `SaleTransactionDetails` demonstrably link `PAT` to other documents, including invoices. Linkage is not uniformly one-to-one or always direct. Do not associate documents solely because they share equipment, or expose `NE`/`MR` as independent repair processes. Confirm the customer-facing process number and grouping rules with Megactec.

Useful existing **views** to inspect as implementation evidence: `RedTekaReport`, `RedTekaReportItem`, `AMTransactionStatusFlow`, `CustomersView`, `SalesInvoices`, `SalesQuotes`. They are not portal API contracts and can include internal or personal information; avoid exposing their output wholesale.

### `PAT` lines and parts (inspected 2026-12-07)
- `SaleTransactionDetails` has `ItemID`, `ItemType`, `Description` and `Quantity`. Article names are in `ItemNames` (`ItemID`, `Description`), one row per item (18,837 rows, 18,837 items). `SaleTransactionDetails.UnitOfSaleID` holds the unit of the line; on the 12,303 `PAT` part lines (after the exclusions of `API_CONTRACT.md` §4.6) it is `UNI` on 12,302 and `A` on 1, and no `Quantity` is fractional or non-positive (range 1 to 10; checked on 2026-12-07).
- `PAT` lines by `ItemType`: 1 → 16,441 (exactly the `E001` lines), 0 → 15,072, -1 → 11 (no matching item).
- References Megactec identified as not being parts, with their `PAT` line counts: `E001` mão de obra 16,441; `E002` deslocação 1,904; `E0003` carga de gás 346; `EDV01` artigo diverso 369; `MTD01` consumíveis 150.
- Of the 12,314 remaining lines (5,571 distinct items), 308 have a line `Description` different from `ItemNames.Description`, so line text can be hand-edited. The portal uses the article name (`API_CONTRACT.md` §4.6).

## 6. Mapping to the current frontend contract

Contract: `megactec-portal/src/types/repair.ts`. These are candidate mappings, not a completed adapter:

| Portal field | Candidate source / remaining decision |
| --- | --- |
| `id` | Backend encoding of the complete document key. |
| `displayNumber` | Confirm the public assistance number and formatting; retain full key internally. |
| `equipment.id`, `equipment.name` | `CustomerImputeID`, `CustomerImpute.Description`, subject to ownership checks and display validation. |
| `equipment.brand`, `model`, `serialNumber` | `UserDefinedImpute.MARCA`, `MODELO`, `SN`; preserve missing values as null. |
| `status.label`, `status.tone`, `isClosed` | `CurrentStatusID` + `TransactionStatus`, through a validated backend mapping. |
| `openedAt`, `updatedAt` | Agreed date semantics plus validated time/timezone conversion. |
| `problemDescription` | `SaleTransaction.Comments` (PAT "Observações"); customer visibility approved by Megactec on 2026-12-03. |
| `statusHistory[]` (`RepairStatusEvent`: `status`, `changedAt`) | `TransactionStatusFlowHistory` (`NewStatusID` + `TransactionStatus`, `DtAlt`/`HrAlt`) for the same document key; ordering, deduplication and timestamp semantics still to be decided. Never expose its `Comments` without a visibility decision. |

RF26 has source history data, and the frontend contract already has the optional `statusHistory` field (`RepairStatusEvent[]`), currently filled only by mock fixtures. The backend adapter that fills it from `TransactionStatusFlowHistory` is not implemented yet.

Portal accounts, verified customer associations, sessions/recovery and notification delivery/read state belong in portal-owned storage. No portal schema has been implemented or confirmed. The presence of legacy `Customer.Intranet*` fields is not evidence that they provide suitable portal authentication.

Next integration decisions: supported backend/Sage access method; customer and equipment authorisation for mismatched records; public text policy; state/closure mappings; timestamp semantics; history ordering and deduplication; polling/events and notification delivery. A restored backup demonstrates available data, not live synchronisation or webhook support.
