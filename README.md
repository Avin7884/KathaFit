# KathaDit

Fashion e-commerce prototype with measurement-based size guidance, personalised recommendations and a future virtual try-on integration.

## Stack

Next.js + TypeScript, PostgreSQL + Prisma, NextAuth, Zod and a provider-agnostic VTON API seam.

## Start locally

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `AUTH_SECRET`.
2. Create a local PostgreSQL database named `kathadit`.
3. Run `npm install`, then `npm run db:generate` and `npm run db:migrate`.
4. Run `npm run dev` and visit `http://localhost:3000`.

## Privacy baseline

Body data is optional. Do not persist source try-on photographs by default; use short-lived storage, explicit consent and a processor agreement before wiring a VTON provider.
