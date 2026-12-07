# Portal do Cliente — Megactec

Vue 3 + TypeScript + Vue Router + Pinia + Tailwind CSS v4.

## Run locally

From this directory, with Node `^22.18.0 || >=24.12.0`:

```sh
npm ci
npm run dev
```

## Current demo

- `/`: dashboard with repair counts, ongoing repairs and equipment summary.
- `/reparacoes`: repair list, accent-insensitive search and active/closed filters.
- `/reparacoes/:id`: status, status history, dates, equipment and the `PAT` observations.
- `/notificacoes`: status-change notifications, newest first, each linked to its repair; unread counter in the menu, mark as read (one, or all those shown), and the state of email notifications (off, email to verify, active) with the action to resend the confirmation link.
- Unknown routes and repair IDs have explicit recovery screens.

All records and process numbers are synthetic; the status labels are the ones Megactec approved (`../docs/AGENTS/API_CONTRACT.md` §7). Sign-in and account activation are a visibly marked demo that runs in the browser: there is **no real authentication, SMS, live Sage connection, email delivery or backend authorisation**. The demo contains one fictional customer's records; this is not proof of customer isolation.

Open **Demonstração → Testar cenários** at the top of the page to select data, empty, error, unauthorised or unavailable states. The loading state appears during each simulated request. Retry repeats the selected scenario; select **Com dados** to restore the normal demo. Refresh reloads static fixtures and does not imply Sage synchronisation.

For optional-field examples and a repair without observations, open the oven repair (`PAT DEMO/38`); for a repair without equipment, open `PAT DEMO/47`. New service requests link to `https://megactec.pt/contact`.

## Structure

- `src/views/`: dashboard, list, detail and not-found pages.
- `src/components/`: shared layout, status badges, repair list and resource states.
- `src/types/repair.ts`: portal-facing domain contract (`../docs/AGENTS/API_CONTRACT.md` §4.1), not a Sage schema.
- `src/types/notification.ts`, `src/services/notifications.ts`: notification contract and service (`API_CONTRACT.md` §6). `src/stores/notifications.ts` holds only the unread count for the menu.
- `src/services/index.ts`: service selection boundary; currently always the mock adapter.
- `src/services/mock/`: synthetic fixtures and simulated failures.
- `src/stores/demo.ts`: session-only scenario selection.
- `src/composables/useResource.ts`: loading/error handling and stale-request protection.

Dates are transported as ISO timestamps and displayed in `pt-PT`, using `Europe/Lisbon`. Only `PAT` documents are shown (no Folhas de Obra), and the only free text shown to the customer is the `PAT` observations. A future backend must map the Sage states to portal keys (the browser never receives a Sage status code), authorise every resource and return `equipment: null` when a `PAT` has no equipment or its equipment belongs to another customer. The proposed routes are in `../docs/AGENTS/API_CONTRACT.md`; none is implemented. See `../docs/AGENTS/ARCHITECTURE.md`.

## Checks

```sh
npm run type-check
npm run lint
npm run test:unit -- --run
npm run build
```

The demo notifications are derived from the status history of the demo repairs, and their read state lives in memory until the page is reloaded. Nothing detects status changes and **no email is sent**: resending the confirmation link is simulated and says so, and there is no page for the link itself (`POST /api/me/email/verify`) yet.

Tests cover navigation, notifications (list, unread counter, marking as read, empty and failure states, email status), search/filter combinations, failure recovery, missing records/fields (including a repair without equipment), status keys, demo activation and login rules, stale requests and date handling. `npm run lint` applies fixes. The build includes type checking.

The production host must serve `index.html` for client-side routes such as `/reparacoes/demo-repair-1` (SPA history fallback).
