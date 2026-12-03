# CinemaBite customer website

React + Vite + React Router, plain CSS (CSS Modules + design tokens in `src/index.css`).
Mobile-first, dark only (it's used inside a dark auditorium), German and English.

## Run

```bash
npm install
npm install react-router-dom
npm run dev
```

The backend must be running on http://localhost:8000. Vite forwards `/api` to it, so no CORS setup is needed.

Open a seat link from the backend seed output, e.g. http://localhost:5173/s/demo-s2-B12

To test on your phone (same Wi-Fi): `npm run dev` prints a Network URL such as http://192.168.1.20:5173.
Open `/s/demo-s2-B12` on it.

## Routes

| Route | Screen |
|---|---|
| `/s/:qrToken` | QR target: finds the seat, then opens the menu (or explains why ordering is closed) |
| `/menu` | Menu, category chips, size picker as a bottom sheet, cart bar |
| `/checkout` | Cart, delivery info, tip, note, pay |
| `/o/:orderId` | Order code + live status (server-sent events) |
| `/o/:orderId/help` | Report a problem |

## Structure

```
src/
  api/          fetch wrapper (ApiError with backend error codes) + endpoint functions
  state/        SessionContext (seat + screening), CartContext (persisted, per seat + screening)
  hooks/        useMenu (cached), useOrder (fetch + EventSource + refetch on tab focus)
  lib/          i18n (de/en), money/time formatting, storage, uuid, order token
  components/   SeatHeader, ProductCard, OptionSheet, Stepper, CartBar, StateScreen
  pages/        Landing, Menu, Checkout, OrderStatus, Help, NoSession
```

## Behaviour worth knowing

- **Prices shown in the cart are display-only.** The backend recalculates everything.
- **Double taps on Pay can't create two orders.** The same cart + tip + note reuses one `Idempotency-Key`.
- **Cart and session survive a reload or a locked phone** (localStorage). Scanning another seat starts a new cart.
- **The order page works after the tab is closed.** The order token is stored; `/o/<id>?token=…` also works on another device.
- **"Simulate payment (dev)"** shows only in `npm run dev`. It goes away when Stripe is added.
