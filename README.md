# Ranjeet Group of Hotels Akola

Production-oriented multi-tenant hotel booking SaaS in one codebase, one Express backend, and one PostgreSQL database.

## Structure

- `client/` - Vite, React, Tailwind CSS, React Router.
- `server/` - Node.js, Express REST API, Firebase Admin auth, Razorpay, Cloudinary, Resend, PDF receipts.
- `database/` - Neon PostgreSQL migrations, clean production seed, and bootstrap templates.
- `docs/` - architecture and deployment notes.

## Run Locally

```bash
npm install
cp .env.example .env
npm run dev
```

The backend reads `.env` from the project root. The Vite frontend reads public `VITE_*` variables from `client/.env.local` when you need Firebase web config in the browser.

Local tenant switching after creating a hotel uses the hotel subdomain:

```text
http://your-hotel-subdomain.localhost:5173/
```

For production, set `VITE_PRIMARY_DOMAIN` and backend `PRIMARY_DOMAIN` to `www.ranjeetgroupofhotels.in`. The public hotel pages are `https://www.ranjeetgroupofhotels.in/rsexclusive`, `https://www.ranjeetgroupofhotels.in/rgexclusive`, and `https://www.ranjeetgroupofhotels.in/ranjeethotel`.

For Vercel, set `VITE_API_BASE_URL=/api`; the Vercel rewrite proxies API calls to Render. For Render, set `CLIENT_ORIGINS=https://www.ranjeetgroupofhotels.in,https://ranjeetgroupofhotels.in` and add any temporary Vercel preview URL you use for testing.

The backend requires `DATABASE_URL` for real database operations. Apply every migration in filename order, then apply the clean seed. Schema changes are intentionally not run inside public web requests because that makes cold starts slower and can create database locks.

```bash
for migration in database/migrations/*.sql; do psql "$DATABASE_URL" -f "$migration"; done
psql "$DATABASE_URL" -f database/seeds/001_initial_hotels.sql
```

PowerShell equivalent:

```powershell
Get-ChildItem database/migrations/*.sql | Sort-Object Name | ForEach-Object { psql $env:DATABASE_URL -f $_.FullName }
psql $env:DATABASE_URL -f database/seeds/001_initial_hotels.sql
```

Bootstrap the first super admin:

```powershell
$env:SUPER_ADMIN_EMAIL="owner@example.com"
$env:SUPER_ADMIN_PASSWORD="ChangeMe123!"
$env:SUPER_ADMIN_NAME="Platform Owner"
npm run bootstrap:super-admin
```

That user can log in at `/login`, then open `/super-admin` and create real hotels, hotel admins, rooms, and inventory. To fully empty a Neon database while keeping schema, run `database/maintenance/empty_app_data.sql`.

## Verification

```bash
npm run lint
npm run test --workspace server
npm run build --workspace client
```

## Security Model

- Firebase Authentication handles identity only.
- PostgreSQL `users.role` and `hotel_admins` enforce application authorization.
- Hotel admin APIs derive tenant access from authenticated user mappings, never from frontend-provided `hotel_id`.
- Booking holds lock PostgreSQL inventory rows and revalidate server-side pricing before creating Razorpay orders.
- Booking confirmation occurs only after verified payment signature or verified idempotent webhook.
- Server-only secrets stay in backend environment variables.
