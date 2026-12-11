# KathaFit frontend

```bash
npm install --prefix frontend
npm run dev --prefix frontend
```

Copy `.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL`.
For Vite-compatible deployment configuration, `VITE_API_URL` is accepted as a
fallback and exposed by `next.config.ts`.
