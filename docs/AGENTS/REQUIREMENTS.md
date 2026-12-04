# Scope and priorities — working summary

Source of scope: [Requisitos Funcionais.md](../Requisitos%20Funcionais.md). Keep that document authoritative for full RF descriptions; this file is a concise implementation guide. It marks status history (RF26) as high priority and account recovery (RF04) as medium priority. Verified Sage source data and remaining integration questions are documented in [SAGE_DATABASE.md](SAGE_DATABASE.md).

## High priority / MVP
- RF01–03, RF05: registration, verified association to one Sage customer, login, logout.
- RF08–12: dashboard, ongoing processes, visual state, link to detail, last update.
- RF13–15, RF17, RF19–22: repair list/detail, assistance process number, current state, `PAT` observations when available (the only customer-visible text), associated equipment.
- RF23–28: obtain/map/display Sage state, show status history and refresh when changed.
- RF29–30: equipment identification, brand/model/serial when available.
- RF40–42: portal notification, email notification and change-of-status notification (real delivery requires backend). Notifications are only for status changes. Email is opt-in: the activation form asks whether the customer wants to be notified about the repair stages and, if so, for their email.
- RF48–52: backend-enforced customer isolation and protection of internal information.
- RF53–58: narrowly scoped Sage data access and handling of failures.

## Medium / later if feasible
- RF04: account recovery.
- RF16, RF18: opening date and last-update date when available (RF12 remains a high-priority dashboard requirement).
- RF43: notification history.
- RF46–47: contact details and link to `https://megactec.pt/contact`.

## Low / future
- Google/Apple login, industrial code, document downloads, SMS, advanced notification preferences.

## Explicit exclusions
- Megactec decision (2026-12-03): the customer sees only the status of their repair and its observations. No equipment history (RF32–33), quotations (RF34–36), invoices or documents (RF37–39, RF59–60), current account or money values.
- No customer-created/edited/deleted equipment or repair processes.
- No quote acceptance/rejection, online payment or digital signatures.
- No direct Sage write operations from the customer portal.
- No internal prices, technician-only notes or extra fields (`Campos Extra` are for Megactec and the brands). The `PAT` observations (`SaleTransaction.Comments`) are customer-visible.
- No new in-portal service-request form; use the existing Megactec contact page.

## Design implication
Build core screens with synthetic data and typed API contracts first. Clearly mark simulated functionality and do not suggest that live Sage integration already works.
