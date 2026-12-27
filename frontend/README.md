# KathaFit frontend

```bash
npm install --prefix frontend
npm run dev --prefix frontend
```

Copy `.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL`.
For Vite-compatible deployment configuration, `VITE_API_URL` is accepted as a
fallback and exposed by `next.config.ts`.

## Wallet checkout

Use Node 24 or newer. From the frontend folder run npm ci, then npm run dev.
Open http://localhost:3000/catalogue and choose Add to bag. Each checkout covers
one piece in size M with free delivery. Keep the same browser for the return.
Orders are linked to a 30-day browser cookie. Check payment retries a lookup
without creating a new charge. Unconfirmed includes cancellations and pending payments.

Sandbox is the default. eSewa uses its public test merchant. For Khalti, copy
.env.example to .env.local and set KHALTI_SECRET_KEY from https://test-admin.khalti.com/.
Restart after editing. PAYMENT_ORIGIN must exactly match the browser origin.
For a remote device or a gateway rejecting localhost use your HTTPS test origin.

This prototype stores receipts in a local SQLite file per mode. Keep the disk
persistent and private. It does not reserve stock, collect shipping addresses,
or reconcile unattended payments. Before real sales implement fulfilment,
authenticated order ownership, rate limits and background reconciliation.
Live mode requires PAYMENT_MODE=live, HTTPS and merchant-issued production keys
(ESEWA_PRODUCT_CODE, ESEWA_SECRET_KEY and KHALTI_SECRET_KEY). Never commit keys.

Run the mocked wallet tests from frontend with:

    npx tsc src/lib/payments.test.ts --outDir .next/payment-tests --module commonjs --target es2022 --esModuleInterop --skipLibCheck
    node .next/payment-tests/payments.test.js
