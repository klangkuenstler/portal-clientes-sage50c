# Project context

## Purpose
**Portal do Cliente — Megactec**, a web application for customers to view the progress of appliance repairs registered in Sage 50c. Main business problem: customers currently need calls/messages to learn repair status.

## Operating workflow (observed / verified in Sage 50c Loja)
- Out-of-warranty requests typically arrive by telephone; warranty requests through brand platforms/email; staff manually create the work order in Sage.
- **Sage integration verified (`CRTL` / `MEGA`)**: live reads from **Sage 50c Loja** work via **`sage-portugal/50c-API`** (`S50cAPI22` / `S50cBO22` / `S50cDL22`) on Windows x86 .NET Framework (requiring `C:\ProgramData\Sage50\Sage 50.ini` pointing to the shared data folder).
- **Repair documents**: registered under Sales documents as **PAT (`Pedido Assistência Técnica`)** and **Folha de Obra** (`ItemTransaction` / `DSOItemTransaction`).
- **Equipment (`EQUIPAMENTO`)**: stored using Sage 50c's built-in **Campos de Imputação a Cliente** (`Tabelas gerais → Gerais → EQUIPAMENTO`, exposed in `50c-API` as `UserDefinedImpute` via `DSOCustomer`), including `MARCA`, `MODELO`, `CodINDUSTRIAL`, `SN`, `GARANTIA`, `DATA DE COMPRA`, `DOC COMPRA`, and `LOJISTA`.
- **Statuses**: configured per document via **Gestão de estados de documentos** (`CurrentStatusID` + `DSOTransactionStatus`). Observed statuses on `PAT`: `02 TECNICO MARCADA`, `04 AGUARDA MATERIAL`, `08 OFICINA`, `09 OFICINA VISEU`, `22 CLIENTE INCONTAC` / `CLIENTE INCONTACTAVEL`, `A RECEBER`.
- **Public vs internal note boundary**:
  - **Customer-safe**: `Totais → Observações` (`ItemTransaction.Comments`).
  - **Strictly internal (never expose)**: `Campos Extra` tab (`ExtraFieldList` / `DSOExtraFields`, including `Comentário`, `ESTADO | PRIVADO`, `TECNICO`, `CODIGO AVARIA`, `Trabalho Realizado`, `AGENDAMENTO`, `DATA DE CONCLUSAO`, `COD AV FG`, `COD AB FG`).
- **Verified schema reference**: [SAGE_DATABASE.md](SAGE_DATABASE.md) records the restored `MEGA` backup inspected on 2026-11-05 — business tables (`SaleTransaction` / `PAT`, `Customer`, `CustomerImpute` / `UserDefinedImpute`, `TransactionStatus`, `TransactionStatusFlowHistory`), joins, ownership mismatches and unresolved mappings. Customer-friendly status labels and closure rules still need validation.
- Customer communications currently include telephone, email and WhatsApp.

## Product boundaries
- Customer-only portal for now. No staff/admin dashboard in MVP.
- One account belongs to one Sage customer; matching by email/phone is a proposed onboarding flow, not proof of identity by itself.
- Show the customer-friendly process number (e.g. `PAT` / `Folha de Obra` reference without exposing internal Sage movement mechanics), equipment, current state, last update and public notes (`Observações` only).
- Desktop-oriented demonstration, responsive on smaller screens.
- Portuguese (Portugal) customer-facing language.

## Brand
Orange `#FF9017`; font Outfit.

## Open questions
- Complete status catalog from `DSOTransactionStatus.GetStatusRS()` and exact rules for which statuses represent closed/delivered repairs (`isClosed`); customer-friendly labels and closure mappings still need validation.
- Exact `TransDocument` codes in Sage for `PAT` and `Folha de Obra` and whether any other document types participate in repairs.
- Event ordering, date/time encoding and source timezone for status changes and `TransactionStatusFlowHistory`.
- How to authorise records when document customer and equipment owner differ (174 `PAT` records in the inspected snapshot).
- Public assistance-number formatting and grouping of related Sage documents.
- Exact SMS/WhatsApp provider and backend rate-limit/retention configuration for the 6-digit phone activation/recovery codes (`DSOCustomer.GetCustomerIDFromPhone`).
- Availability of quote/invoice PDFs and reliable update/notification triggers.

Document answers here as they are confirmed. Never convert examples into asserted facts.
