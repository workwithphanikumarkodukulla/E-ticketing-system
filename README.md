# Hacknova 2K27 · ANITS Hackathon

A full-stack team registration and ticketing platform for Hacknova 2K27, the national-level 24-hour hackathon at Anil Neerukonda Institute of Technology and Sciences (ANITS), Visakhapatnam, on 5–6 January 2027.

## Stack

- Client: React, Vite, Tailwind CSS, Framer Motion, Lucide, React Router
- API: Node.js, Express, node-postgres, Neon Postgres
- Payments: direct UPI QR with organizer-reviewed transaction references
- Tickets: random single-use QR tokens, server-generated PDF email attachment
- Email: Nodemailer over SMTP

## Requirements

- Node.js 20 or newer and npm
- Neon Postgres project
- A UPI ID for direct payments
- SMTP credentials to send email (optional for local UI/API work)

## Local Setup

From the repository root:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm.cmd --prefix client install
npm.cmd --prefix server install
```

For local frontend development against a hosted API, set `VITE_API_URL=/api` and `VITE_API_PROXY_TARGET` to the API origin in `client/.env`; Vite will proxy requests through the dev server.

The repository is linked to Neon. Pull the linked branch's environment values, then set the app-specific settings in `server/.env`:

```dotenv
JWT_SECRET=use-a-random-secret-at-least-32-characters-long
CLIENT_URL=http://localhost:5173
UPI_ID=your-upi-id@bank
ADMIN_EMAIL=organizer@anits.edu.in
ADMIN_PASSWORD=replace-with-a-strong-password
JURY_EMAIL=jury@anits.edu.in
JURY_PASSWORD=replace-with-a-different-strong-password
```

Apply the SQL migration to the linked Neon branch before starting the API:

```powershell
neon env pull
npm.cmd --prefix server run migrate
```

The migration command uses `DATABASE_URL_UNPOOLED` for schema changes. The API uses pooled `DATABASE_URL`.

Terminal 1 — frontend:

```powershell
Set-Location client
npm.cmd run dev
```

Terminal 2 — backend:

```powershell
Set-Location server
npm.cmd run dev
```

The site is at `http://localhost:5173`; the API is at `http://localhost:4000/api`. Opening `http://localhost:4000/` redirects to the configured client origin. The API health check is `http://localhost:4000/api/health`.

In Command Prompt, use `npm` instead of `npm.cmd`. In PowerShell, `npm.cmd` avoids the script execution policy error that can block `npm.ps1`.

On API startup, organizer and jury accounts are provisioned from `ADMIN_EMAIL`/`ADMIN_PASSWORD` and `JURY_EMAIL`/`JURY_PASSWORD`. Use different email addresses and unique passwords of at least 16 characters, and set them in the hosting provider's secret environment settings. The jury account password is updated from the environment on each API startup. Organizer sign-in is at `/admin/login`; jury sign-in is at `/jury/login`.

## UPI Payments

Set `UPI_ID` in `server/.env` to the organizer's valid UPI address. The API generates a QR code containing the payee, exact registration amount, and registration reference. Participants submit the transaction reference after paying; registrations remain pending until an organizer checks the incoming transfer in the bank/UPI account and approves it from the admin Payments tab. Scanning a QR code or submitting a reference does not prove that funds were received, so never approve without checking the account.

## Email

To send registration and ticket messages, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and optionally `MAIL_FROM` in `server/.env`. Without SMTP configuration, registrations and payments still work, but email is skipped. Successful payment emails include the PDF ticket. Published announcements are emailed to paid team leaders.

## Event Configuration

The event API seeds Hacknova 2K27, the CSE Department at ANITS, a January 5, 2027 start, and a 100-team limit. Registration opens on December 20, 2026. Registration fees are fixed per team size: 2 members ₹700, 3 members ₹999, 4 members ₹1,300, and 5 members ₹1,500. Organizer event settings are available from the dashboard; registration closes when the organizer turns it off or the configured team limit is reached.

Run `npm run migrate` from the `server` directory before deploying the updated API. Migration `002_hacknova_2027.sql` updates the event configuration and registration schema; migration `003_project_submissions.sql` adds separate team project-link submissions; migration `004_jury_scoring.sql` enables the jury role and per-participant round scores.

## Main Routes

- `/` — intro video followed by Hacknova event information, schedule, prizes, rules, and registration fees
- `/register` — 3-step team registration and UPI QR payment
- `/login` — participant sign-in
- `/dashboard` — registration status, ticket with team member names, My Squad roster, and separate project-link submissions
- `/admin/login` — organizer sign-in
- `/admin` — team/student totals, full team roster and CSV export, attendance export, project submission review, payment review, jury-score leaderboard, and event settings
- `/jury/login` — jury sign-in
- `/jury` — searchable paid/confirmed teams with Round 1 and Round 2 participant scoring
- `/scanner` — camera QR scanner and manual token verification for organizers

## API Overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/event`, `GET /api/announcements`
- `POST /api/registrations`, `GET /api/registrations/mine`, `PUT /api/registrations/:id/submissions/:kind`
- `POST /api/payments/upi/:registrationId`, `POST /api/payments/upi/:registrationId/submit`, `GET /api/payments/status/:registrationId`
- `POST /api/admin/payments/:paymentId/approve`, `POST /api/admin/payments/:paymentId/reject`
- `POST /api/tickets/verify`, `POST /api/tickets/check-in`
- `GET /api/admin/analytics`, `/api/admin/registrations`, `/api/admin/payments`, `/api/admin/tickets`, `/api/admin/check-ins`, `/api/admin/attendance`, `/api/admin/submissions`
- `GET /api/jury/teams`, `PUT /api/jury/rounds/:round/registrations/:id`, `GET /api/admin/leaderboard`
- `PUT /api/admin/event`, `POST /api/admin/announcements`, `GET /api/admin/announcements`

Organizer endpoints require an `admin` JWT; jury scoring endpoints require a `jury` JWT. Participants cannot read scores. Each jury score is 0–100 per participant per round and is stored against the registration with the jury account that entered it. Round averages are arithmetic means across the full team roster; the overall leaderboard averages both rounds equally and ranks only teams with all participant marks in both rounds. Awards are assigned to the top three, followed by two consolation places. Ties are ordered by overall average, Round 2 average, Round 1 average, then team name. Organizers can view marks and rankings but cannot edit scores.

## Production Deployment

- Deploy the client and API separately or behind one reverse proxy. Set `CLIENT_URL` to the exact deployed client origin and `VITE_API_URL` to the deployed API base ending in `/api`.
- The root `render.yaml` configures the client as a Render Static Site and rewrites client routes to `/index.html`, so refreshing routes such as `/admin` serves the SPA. For an existing manually created Render Static Site, add the same rewrite in its Redirects/Rewrites settings (`/*` → `/index.html`, action `Rewrite`) or sync the Blueprint configuration. The Docker-based client already has an Nginx fallback in `client/nginx.conf`.
- Use the Neon pooled `DATABASE_URL` for the API and direct `DATABASE_URL_UNPOOLED` for migrations.
- Set long, unique secrets for `JWT_SECRET` and SMTP. Keep server secrets out of source control. Configure `UPI_ID` to the receiving account monitored by organizers.
- Serve both over HTTPS, restrict CORS, rotate initial organizer credentials, and configure backups/monitoring.
- The client build is produced with `npm run build`; serve `client/dist` from a static host. Start the API with `npm start`.

## Production checks

The API validates required configuration at startup and fails fast if `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, or a valid `UPI_ID` is missing. In `NODE_ENV=production`, configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JURY_EMAIL`, and `JURY_PASSWORD`, use HTTPS origins in `CLIENT_URL`, and provide a long random `JWT_SECRET`.

```powershell
npm.cmd run build
npm.cmd run test
npm.cmd --prefix server start
```

Container builds are available:

```powershell
docker build -t vibecoding-api ./server
docker build --build-arg VITE_API_URL=https://api.example.com/api -t vibecoding-client ./client
```

Run the API container with `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (for migrations), `JWT_SECRET`, `CLIENT_URL`, `UPI_ID`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JURY_EMAIL`, `JURY_PASSWORD`, and email variables supplied by your deployment platform or secret manager. Apply migrations during deployment with `npm run migrate`. Use `/api/health` for liveness and `/api/ready` for Neon Postgres readiness.

## Notes

All application data (users, registrations, UPI payment references, tickets, check-ins, project submissions, event settings, and announcements) is stored in Neon Postgres. The schema migrations are in `server/migrations/`. Applying them creates or updates the schema; they do not import historical MongoDB records. Direct UPI transfers are manually reconciled; there is no automatic payment confirmation. Do not start the updated API against a database until the migrations have been applied.
