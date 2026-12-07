# Authentication design (proposed)

Status: **proposal, December 2026**. Not implemented beyond the frontend demo (`megactec-portal/src/services/mock/auth.ts`). Has not been through the `sage-architect` review yet. Items marked *to verify* depend on the real `50c-API` or on Megactec decisions.

Covers RF01–RF05, RF48–RF52 and RNF01–RNF07, RNF77, RNF79.

## 1. Backend layout
- **Public API (ASP.NET Core)** owns accounts, sessions, rate limits, SMS dispatch and a portal-owned database (separate from Sage's).
- **Sage adapter (Windows x86 .NET Framework, `50c-API`)** is an internal service exposing a few read-only operations (find customers by phone, get customer, list repairs). Reachable only from the public API (localhost or shared secret).
- Rationale: login and sessions depend only on the portal database, so a Sage outage does not lock customers out. Only activation and repair data need Sage.
- Simpler fallback: a single x86 .NET Framework Web API doing everything (fewer moving parts, older stack).
- Serve the SPA and `/api` from the same origin through a reverse proxy to avoid CORS and cross-site cookie issues.

## 2. Sessions
- **Opaque cookie, not JWT.** `__Host-mtc_session`: random 256-bit ID, `HttpOnly`, `Secure`, `SameSite=Lax`. The database stores only a SHA-256 of the ID. (A JWT cannot be revoked, and keeping one in localStorage exposes it to XSS.)
- Lifetimes: 24 h idle (sliding), 14 days absolute.
- New session ID at every login. All sessions of an account are revoked on password reset.
- CSRF: state-changing requests require a JSON body and an `X-Portal-Request: 1` header, and the server checks `Origin`.
- The SPA learns who is logged in through `GET /api/auth/session` and stores nothing in browser storage. The `sessionStorage` copy of `AuthUser` exists only in the mock.

## 3. Portal database
| Table | Main fields |
|---|---|
| `PortalAccount` | `Id`, `SageCustomerId` (unique), `Email` (nullable; unique filtered index on the normalised email `WHERE EmailVerifiedAt IS NOT NULL`, so only verified emails are unique; only for opted-in email notifications), `EmailVerifiedAt`, `PhoneE164`, `PasswordHash`, `Status`, `FailedLoginCount`, `LockedUntil`, `PasswordChangedAt`, `LastLoginAt` |
| `OtpChallenge` | `Id`, `Purpose` (`activation` / `recovery`), `PhoneE164`, `CandidateCustomerId` (server-side only), `CodeHmac`, `ExpiresAt` (10 min), `Attempts` (max 5), `ConsumedAt`, `RequestIp` |
| `Session` | `IdHash`, `AccountId`, `CreatedAt`, `LastSeenAt`, `ExpiresAt`, `RevokedAt`, `UserAgent` |
| `AuthEvent` | audit log: type, account, IP, time, outcome. Never codes or passwords |

- **Passwords:** ASP.NET Identity `PasswordHasher<T>` (PBKDF2) used standalone. Minimum 8 characters plus a common-password check.
- **OTP codes:** store an **HMAC-SHA256 keyed with a server-side secret**, not a salted hash. A 6-digit code has only 10⁶ values, so a salted hash is crackable offline if the database leaks.

## 4. Flows
### Activation (RF01, RF02)
1. `POST /api/auth/activation/code {phone}`: normalise to E.164, ask the adapter for matching customers (`DSOCustomer.GetCustomerIDFromPhone`).
   - Exactly one match, not yet bound, mobile number → send the code.
   - No match, several matches, or a landline → send nothing, log for Megactec staff.
   - The response is always the same generic message, so numbers cannot be probed.
2. `POST /api/auth/activation/complete {phone, code, password, notificationEmail}`. `notificationEmail` is `null` unless the customer answered yes to "Quer ser notificado das fases de reparação do seu equipamento?". When given, the backend sends a verification link.
   1. Verify the code against the latest unused challenge (constant-time compare).
   2. Re-resolve the customer in Sage; it must still match the same `CustomerID`.
   3. Ensure the customer has no account yet; if it has, point the user to recovery (409 `account-exists`). If `notificationEmail` is held **verified** by another account, return 409 `email-in-use`; an unverified claim by another account does not block.
   4. Create the account, open a session, return `AuthUser`.

### Login (RF03)
Identifier is phone (every account) or email (only accounts whose email is verified), plus password; an identifier containing `@` is treated as an email, otherwise as a phone, never both; checks only the portal database. Every failure returns the same message. When no account exists the server still runs a hash check, so timing leaks nothing. After 5 failures the account is locked for 15 minutes.

### Recovery (RF04)
- Code is sent only if an active account has that phone **and** the number is still on the customer's Sage record (protects against reassigned numbers). Same generic response otherwise.
- Completing sets the new password and revokes all sessions. It does not log the user in.

### Logout (RF05)
`POST /api/auth/logout` revokes the session and clears the cookie.

### Rate limits
- Code requests per phone: 1 / 60 s, 5 / hour, 10 / day. Per IP: 20 / hour.
- Wrong codes: after 5 attempts the challenge is invalidated.

## 5. API contract (maps to `AuthService`)
| `AuthService` method | Endpoint |
|---|---|
| `getSession` | `GET /api/auth/session` → `{ user: AuthUser \| null }` |
| `signIn` | `POST /api/auth/login` |
| `requestActivationCode` / `activateAccount` | `POST /api/auth/activation/code` · `POST /api/auth/activation/complete` |
| `requestRecoveryCode` / `confirmRecovery` | `POST /api/auth/recovery/code` · `POST /api/auth/recovery/complete` |
| `signOut` | `POST /api/auth/logout` |

- Errors: `{ code: AuthErrorCode, message }` with status 400, 401, 409, 429 or 503.
- Interface changes: `signInDemo` and `demoCodeHint` become mock-only, and the demo button is hidden outside mock mode. The real API always returns `isDemo: false`.

## 6. Customer isolation (RF48–RF52)
- The customer scope is derived server-side: session → `AccountId` → `SageCustomerId`. No data endpoint accepts a customer ID in the request.
- Repair detail: load the document, check its customer matches the session's, otherwise return **404** (not 403), so other customers' documents cannot be detected.
- Tests with two synthetic customers A and B: A fetching B's repair → 404; no session → 401; no endpoint reads a customer ID from the request.

## 7. Frontend changes
- `VITE_API_MODE=mock|http` selects the adapters in `src/services/index.ts`; add HTTP implementations of `AuthService` and `RepairService`.
- Shared HTTP helper sends the CSRF header. On 401 it resets the auth store and redirects to login with `redirect`. 404 shows the not-found state.
- Router guards stay as they are.

## 8. Implementation order
1. Contract and frontend prep: HTTP helper, mock/real switch, demo-only pieces isolated.
2. Backend auth core without Sage: database, hashing, sessions, login/logout/session, rate limits, tests. Fake customer lookup and console SMS sender, labelled as dev.
3. OTP flows: fake SMS first, then the real adapter lookup against a test copy of the company data.
4. Isolation on repair endpoints with the A/B tests.
5. Real SMS provider (Megactec decision). Until then the demo must state that SMS is simulated.
6. Google/Apple login (RF06/RF07): out of scope.

## 9. Decisions and open questions
Decided (team, December 2026):
- **Code delivery:** Megactec pays for message delivery. WhatsApp is acceptable as a channel. The provider is still open; keep delivery behind a `CodeSender` interface so SMS or WhatsApp can be plugged in.
- **Manual activation:** accepted as a last resort (not preferred) for customers with no mobile, or whose number is on several customers. Megactec staff generate a one-time activation code for a specific `CustomerID` and hand it over directly. Low priority; the portal has no staff UI, so this would be a backend tool.
- **Email verification:** required before sending email notifications (RF41). P0, because email is now an opt-in on the activation form (Megactec, 2026-12-03). Verifying an address clears it, in the same transaction, on every other account holding it unverified, and invalidates their pending tokens.
- **GDPR:** consent text and retention periods for `AuthEvent` and expired challenges must be defined. Still needs Megactec input.

Open:
- Which SMS/WhatsApp provider. WhatsApp business messaging usually requires a pre-approved message template for verification codes, and charges per message.
- *To verify:* whether `GetCustomerIDFromPhone` returns only one `CustomerID` when a number is on several customer records. If so, the backend cannot detect shared numbers with it alone, and must find another way in the `50c-API` to list every customer with that number. Test with two synthetic customers sharing a number.
