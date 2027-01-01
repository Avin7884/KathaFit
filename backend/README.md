# KathaFit backend

This separate Express API shares the existing root Prisma schema and root
dependencies (@prisma/client, bcryptjs, zod). Public registration always creates
CUSTOMER accounts. Admin accounts are created only through the local CLI.
Passwords are hashed with bcrypt; authentication uses a one-hour HTTP-only
signed cookie. The API verifies the account and its role against PostgreSQL
on every protected request.

## Local setup (PowerShell)

Run from the project root. Install and start PostgreSQL locally, create an
empty database named kathadit, and obtain the database username/password.

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
Copy-Item .env.example .env # only if .env doesn't already exist
```

Edit the root .env to set DATABASE_URL to your own PostgreSQL connection
string (URL-encode special characters in the password) and AUTH_SECRET to a
random value. Generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Do not commit .env, passwords or secrets. Then run:

```powershell
npm run db:generate
npm run db:migrate -- --name init
npm run dev --prefix backend
```

In a second PowerShell terminal:

```powershell
npm run dev --prefix frontend
```

Use localhost consistently: frontend http://localhost:3000 and backend
http://localhost:3001. If the frontend is served on another port, set
FRONTEND_ORIGIN in the root .env and restart the backend.

## Create an admin account

In a third terminal at the root:

```powershell
$env:ADMIN_EMAIL = Read-Host "Admin email"
$secret = Read-Host "Admin password (at least 12 characters)" -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $secret).Password
try {
  npm run admin:create --prefix backend
} finally {
  Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:ADMIN_EMAIL -ErrorAction SilentlyContinue
  $secret.Dispose()
}
```

The script refuses to overwrite an existing account. Sign in at /login;
admins are redirected to /admin and customers to /catalogue. The dashboard
is read-only for now.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| GET | /health | Public (database connectivity) |
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Signed in |
| POST | /auth/logout | Public (clears cookie) |
| GET | /admin/overview | Admin only |

Mutating requests must have Origin matching FRONTEND_ORIGIN. Browser Axios
requests include cookies. Password hashes never appear in responses.

## Testing

```powershell
npm test --prefix backend
npm run typecheck --prefix frontend
```

Manual smoke test: register a customer, verify the user exists in PostgreSQL
without a plaintext password, sign in, confirm direct /admin access is
denied, log out, create the admin using the CLI, sign in as admin and confirm
the customer count changes. The dashboard shows zero values for empty tables.

## Prototype boundaries

Use HTTPS and NODE_ENV=production for deployment (secure cookies). Local
authentication uses a single-process, in-memory throttle. Before public
deployment, add a shared limiter, email verification, password recovery,
and server-side session revocation. Logout clears the cookie but does not
revoke an already-copied signed token before its one-hour expiry.

## Optional Google sign-in

Google OAuth is disabled until the root .env contains GOOGLE_CLIENT_ID and
GOOGLE_CLIENT_SECRET. In Google Cloud Console, configure the Google Auth
Platform consent screen (External for general customers), add a test user
while the app is in testing mode, and create a Web application OAuth client.
Add this exact authorized redirect URI:

```text
http://localhost:3001/auth/google/callback
```

Copy the client ID and secret into the root .env, never into frontend files.
If you deploy the API, set GOOGLE_CALLBACK_URL to its HTTPS callback and
register that exact address with Google. Keep FRONTEND_ORIGIN configured.

After applying the updated Prisma schema, run from the project root:

```powershell
npm run db:migrate -- --name google_auth
npm run db:generate
npm run dev --prefix backend
```

Do not accept a database reset if you have existing data or missing migration
history; reconcile the local migration history first. The schema adds an
optional unique googleSubject field to User. Existing password accounts remain
unchanged. New Google users are CUSTOMER accounts, and existing Google users
are matched by Google's stable account ID, not by mutable email. If a verified
Google email already belongs to a password account, use the original login
method; automatic linking is deliberately blocked. Admins continue to use their
existing credentials. Google's access and ID tokens are not stored in the
database or returned to the browser. The app issues its existing HTTP-only
session cookie after a verified Google login.

Restart the frontend too if necessary; both /login and /register have a
Continue with Google action. No new npm package is required.

### Migration history and existing databases

The checked-in migrations include `20261230000000_init`, generated from the
schema before Google sign-in, and `20261230000100_google_auth`. The Google
migration only adds the nullable `User.googleSubject` column and its unique
index; it does not alter password hashes, roles, or existing account records.

For an empty database, configure DATABASE_URL locally and apply the history:

```powershell
npx prisma migrate deploy
npm run db:generate
```

For a populated database without Prisma migration history, back it up and
compare its schema with the initial migration first. Only if they match,
record the initial migration as already applied, then deploy the Google change:

```powershell
npx prisma migrate resolve --applied 20261230000000_init
npx prisma migrate deploy
npm run db:generate
```

Do not baseline an unmatched schema, rerun an initial migration over existing
tables, reset the database, or overwrite existing migration history. If the
database already has a different history, reconcile it before deployment.
