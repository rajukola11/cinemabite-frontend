# CinemaBite frontend

Web app for seat-side food ordering in cinemas. It has three areas:

- **Guests** scan the QR code on their seat and order from their phone. No app or account needed.
- **Kitchen and runners** handle orders on a live board, on a tablet or monitor.
- **Managers** run the menu, showtimes, screens and QR codes, the team and settings.

React 19 · Vite · React Router · Stripe Elements · plain CSS (CSS Modules + design tokens) · German and English

The API lives in a separate repo, `cinemabite-backend`.

## Run it locally

```bash
npm install
npm run dev
```

The backend must be running on http://localhost:8000. Vite forwards `/api` to it, so no CORS setup is needed in dev.

| Open | To see |
|---|---|
| http://localhost:5173/s/demo-s2-B12 | Guest ordering (seat B12, Screen 2) |
| http://localhost:5173/staff | Staff sign-in: `kitchen@demo.cinemabite.de`, `runner@…` or `manager@…`, password `demo-password` |

The demo data comes from `python -m scripts.seed` in the backend. If the guest page says "no screening right now",
run the seed again.

**On your phone (same Wi-Fi):** `npm run dev` prints a Network URL such as `http://192.168.1.20:5173`. Open
`/s/demo-s2-B12` on it.

**Production:** the `Dockerfile` builds the app and serves it with Caddy, which also provides automatic HTTPS, security
headers, and forwards `/api` to the backend on the same domain, so `VITE_API_URL` isn't needed. It's started by the
backend repo's `deploy/docker-compose.prod.yml`; see the backend's `DEPLOY.md`. The two repos must sit side by side.

## Routes

| Route | Who | Screen |
|---|---|---|
| `/s/:qrToken` | guest | QR target: finds the seat, then opens the menu or explains why ordering is closed |
| `/menu` | guest | Menu, category chips, size picker (bottom sheet), cart bar |
| `/checkout` | guest | Cart, delivery info, tip, note, pay |
| `/o/:orderId/pay` | guest | Stripe payment (cards, Google Pay, Apple Pay); lazy loaded |
| `/o/:orderId` | guest | Order code and live status |
| `/o/:orderId/help` | guest | Report a problem |
| `/staff/login` | staff | Sign-in |
| `/staff` | staff | Live order board; columns depend on the role |
| `/staff/manage/menu` | manager | Categories, products, sizes, allergens, sold-out switches |
| `/staff/manage/showtimes` | manager | Screenings per day, repeat for following days |
| `/staff/manage/screens` | manager | Screens, seat map, delivery modes, new QR code per seat |
| `/staff/manage/screens/:id/qr` | manager | Printable A4 QR sticker sheet (`?seat=<id>` prints one) |
| `/staff/manage/team` | manager | Staff accounts, roles, deactivate, reset password |
| `/staff/manage/settings` | manager | Kitchen open/closed, pause screens, ordering window |

Everything under `/staff` is a separate, lazy-loaded chunk, so guests on mobile data never download it.

## Structure

```
src/
  api/            fetch wrapper (ApiError with backend error codes) + guest endpoints
  state/          SessionContext (seat + screening), CartContext (persisted per seat + screening)
  hooks/          useMenu (cached), useOrder (fetch + EventSource + refetch on tab focus)
  lib/            i18n (de/en, registerStrings), money/time formatting, storage, uuid, order token
  components/     guest UI: SeatHeader, ProductCard, OptionSheet, Stepper, CartBar, StateScreen
  pages/          guest pages: Landing, Menu, Checkout, OrderStatus, Help, NoSession
  staff/
    StaffApp.jsx      routes for /staff/*
    StaffAuth.jsx     staff login state
    api.js            staff endpoints + fetch-based SSE reader
    useBoard.js       live board: snapshot, updates, reconnect, new-order/issue alerts
    sound.js          new-order chime (WebAudio)
    strings.js        staff texts
    components/       StaffHeader (+ manager tabs), OrderCard, CancelDialog
    pages/            Board, Login
    manage/           manager area: pages, ProductEditor, shared ui.jsx, useManageApi, strings
```

## Behaviour worth knowing

**Guests**
- **Display only:** prices shown in the cart are only for display. The backend recalculates everything.
- **Pay:** a double tap can't create two orders. The same cart + tip + note reuses one `Idempotency-Key`.
- **Saved state:** the cart and session survive a reload or a locked phone. Scanning another seat starts a new cart.
- **Order page:** it keeps working after the tab is closed, and `/o/<id>?token=…` opens it on another device.
- **Dark theme:** used on purpose, because the phone is used in a dark auditorium.
- **Payment:** with `PAYMENT_PROVIDER=stripe` in the backend, checkout goes to `/o/:id/pay`. Stripe.js is downloaded
  only on that page. After paying, the status page shows "Confirming your payment…" until Stripe's webhook arrives
  (usually a second or two). A declined card can be retried on the same order.
- **Refunds:** a refund for a cancelled paid order shows on the guest's status page and on the staff card.

**Staff board**
- **Urgency:** cards turn amber, then red, when an order waits too long in one step. The limits are in `OrderCard.jsx`.
- **Problems:** customer problem reports on finished orders appear in a red strip at the top for every role, with a
  chime.
- **Sound:** tap **Sound off** once per page load to enable the chime, because browsers block sound until you tap.
- **Double taps:** if two tablets tap the same order, the second gets "changed by someone else" and both boards resync.

**Manager**
- **Prices:** type them like `4,50` or `4.50`; they're stored as cents, VAT included.
- **Showtimes:** entered in the cinema's local time. "Repeat" keeps the same clock time, even across a DST change.
- **QR sheet:** print at **100 % scale**; "fit to page" changes the sticker size. Twelve stickers per A4 page,
  with dashed cutting lines.
- **New QR code:** a seat's old sticker stops working immediately; print and stick the new one.

## Adding text

All visible text goes through `t('key')`. Guest texts are in `src/lib/i18n.jsx`, staff texts in
`src/staff/strings.js`, and manager texts in `src/staff/manage/strings.js`. Add every key in both `de` and `en`.

## Known limits

- **No Impressum or privacy policy (Datenschutzerklärung) pages yet.** Both are legally required in Germany before
  real guests use the app.
- **Content-Security-Policy is report-only** in the `Caddyfile` until a live Stripe payment has been checked for
  violations; then switch it to enforcing.

- **Payment testing:** with the backend's dev provider, "Simulate payment (dev)" appears in `npm run dev` instead of
  Stripe. Setting up Stripe test mode is described in the backend README.
- **Product images:** a link only, no upload.
- **Sold-out switches:** only managers can use them; kitchen access is planned.
