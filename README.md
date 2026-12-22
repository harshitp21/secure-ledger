# SecureLedger

A full-stack personal transaction and expense tracker with a synchronous, rule-based fraud screening engine and an admin adjudication console, built with Next.js 14 (App Router), TypeScript, Mongoose, NextAuth.js, Tailwind CSS, and Recharts.

- Live Production App: [https://secure-ledger-six.vercel.app](https://secure-ledger-six.vercel.app)
- Login Portal: [https://secure-ledger-six.vercel.app/login](https://secure-ledger-six.vercel.app/login)

## Demo

Screenshots: _Placeholder — add dashboard, transaction modal, and admin queue screenshots here._

## Features

- **Authentication & Role Protection**: Email/password signup and login via NextAuth.js (`CredentialsProvider` with JWT sessions). Passwords are hashed with `bcryptjs` (12 salt rounds on `/api/auth/register`; 10 salt rounds in `scripts/seed.ts`). Signing up auto-creates a linked `Account` with a starting balance of ₹50,000 (`savings` or `current`). Middleware (`middleware.ts`) and server-side route checks (`session.user.role === "admin"`) restrict `/admin` and `/api/admin/*` to admins.
- **Simulated Accounts & Append-Only Transaction API**: Authenticated users can view their ledger balance, available balance (ledger balance minus pending debit holds), cumulative completed inflows/outflows, and create `credit` or `debit` transactions across 9 categories (`food`, `rent`, `shopping`, `transfer`, `entertainment`, `utilities`, `salary`, `investment`, `other`). There are no `PUT`, `PATCH`, or `DELETE` endpoints for transactions.
- **Synchronous Fraud Detection Engine (`lib/fraud-rules/`)**: Every new transaction is evaluated across 5 modular rules before settlement. Transactions with `riskScore >= 50` are marked `status: "pending"` and are not applied to `Account.balance` until an admin approves or rejects them.
- **Admin Adjudication Console (`/admin`)**: Displays pending or resolved flagged transactions (sortable by `riskScore`, `timestamp`, or `amount`), shows the exact triggered rule reasons, charts rule trigger counts, and lets admins `approve` or `reject` pending transactions with an optional note.
- **Compliance Audit Trail (`AuditLog`)**: Every admin `approve` or `reject` action writes a record to the `AuditLog` collection with `adminId`, `action`, `transactionId`, `note`, and `timestamp`.
- **User Dashboard (`/dashboard`)**: Displays account summary cards, a pending-hold alert banner, Recharts visualizations (category spending donut chart and credit/debit timeline area chart), a searchable/filterable paginated transaction table, and a transaction creation modal with demo presets.

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| Framework | Next.js `14.2.15` (App Router) | Frontend pages, middleware, and serverless API routes |
| Language | TypeScript `5.x` | End-to-end type safety |
| UI & Styling | React `18.3.1`, Tailwind CSS `3.4.x`, `lucide-react` | Dark-mode UI components and icons |
| Charts | Recharts `2.13.x` | Category breakdown donut, volume area chart, and admin rule-frequency bar chart |
| Database / ODM | MongoDB / MongoDB Atlas via Mongoose `8.7.x` | Schemas, indexes, and conditional single-document balance updates (with in-memory fallback in `lib/store.ts`) |
| Authentication | NextAuth.js `4.24.x` + `bcryptjs` | Credentials login, JWT sessions, bcrypt password hashing |
| Validation | Zod `3.23.x` | Request payload validation on auth, transactions, and admin actions |

## Fraud Detection Rules

Rules live in [`lib/fraud-rules/`](./lib/fraud-rules/) and are executed sequentially by `runFraudScreening` in [`lib/fraud-rules/index.ts`](./lib/fraud-rules/index.ts) against `account.balance` and up to the user's latest **50** transactions (`recentTransactions`).

Each rule returns a `score`, `triggered` boolean, and optional `reason`. Non-zero rule scores are combined with diminishing returns:

```ts
compoundScore = compoundScore === 0
  ? score
  : compoundScore + (score * (100 - compoundScore)) / 100;
```

The final `riskScore` is rounded and clamped to `0–100`. A transaction is flagged (`isFlagged = true`, saved as `status: "pending"`) when `riskScore >= 50`.

1. **High Amount Rule ([`high-amount.ts`](./lib/fraud-rules/high-amount.ts))**
   - Fixed threshold: `amount >= 100000` (₹1,00,000), evaluated for both `credit` and `debit`.
   - Balance ratio threshold: `type === "debit" && currentBalance > 0 && amount >= currentBalance * 0.8` (>= 80% of current account balance).
   - Scores: `+60` (`triggered: true`) if both fixed and ratio conditions match; `+55` (`triggered: true`) if only fixed threshold matches; `+50` (`triggered: true`) if only debit ratio matches; `0` otherwise.

2. **Velocity Spike Rule ([`velocity.ts`](./lib/fraud-rules/velocity.ts))**
   - Counts prior transactions in `recentTransactions` within a rolling 10-minute window (`0 <= currentTime - tx.timestamp <= 10 * 60 * 1000` ms).
   - Scores: `+55` (`triggered: true`) when `count >= 5` prior transactions in the window; `+20` (`triggered: false`, no flag reason) when `count === 4`; `0` otherwise.

3. **Round-Trip Structuring Rule ([`round-trip.ts`](./lib/fraud-rules/round-trip.ts))**
   - Searches `recentTransactions` for a transaction of the opposite `type` (`credit` vs `debit`) within a 30-minute window (`0 <= currentTime - tx.timestamp <= 30 * 60 * 1000` ms) whose amount is within +/-5% (`Math.abs(tx.amount - currentAmount) / currentAmount <= 0.05`, regardless of status).
   - Scores: `+55` (`triggered: true`) when matched; `0` otherwise.

4. **New Recipient + High Value Rule ([`new-recipient.ts`](./lib/fraud-rules/new-recipient.ts))**
   - Applies when `type === "debit"` and `recipient.trim()` is non-empty.
   - Checks `recentTransactions` (latest 50) for any `completed` transaction with the same case-insensitive trimmed `recipient`.
   - Scores: `+55` (`triggered: true`) if no prior completed match is found and `amount >= 25000`; `+20` (`triggered: false`, no flag reason) if no prior completed match is found and `amount >= 10000` (and `< 25000`); `0` otherwise.

5. **Odd Hours Rule ([`odd-hours.ts`](./lib/fraud-rules/odd-hours.ts))**
   - Evaluates `txDate.getHours()` using `simulatedTimestamp` if supplied, otherwise `currentTime` / `new Date()`.
   - Triggers when `hour >= 0 && hour < 5` (`00:00` to `04:59` in the **server's local timezone** — on Vercel, serverless functions run in UTC).
   - Scores: `+50` (`triggered: true`) if `type === "debit" && amount >= 15000`; `+35` (`triggered: true`) otherwise.

## Data Model

Defined in [`models/`](./models/):

- `users` ([`models/User.ts`](./models/User.ts)): `name`, `email` (unique, lowercase, indexed), `passwordHash`, `role` (`"user" | "admin"`, indexed), `createdAt`, `updatedAt`.
- `accounts` ([`models/Account.ts`](./models/Account.ts)): `userId` (ref `User`, indexed), `accountNumber` (unique), `balance` (default `50000`, `min: 0`), `accountType` (`"savings" | "current"`), `currency` (default `"INR"`), `createdAt`, `updatedAt`.
- `transactions` ([`models/Transaction.ts`](./models/Transaction.ts)): `accountId` (ref `Account`, indexed), `userId` (ref `User`, indexed), `type` (`"credit" | "debit"`), `amount` (`min: 1`), `category`, `description`, `recipient`, `riskScore` (`0–100`, indexed), `flagReasons` (`string[]`), `status` (`"completed" | "pending" | "rejected"`, indexed), `timestamp`, `createdAt`, `updatedAt`. Compound indexes: `{ userId: 1, timestamp: -1 }`, `{ status: 1, riskScore: -1 }`, `{ status: 1, timestamp: -1 }`.
- `auditlogs` (`AuditLog` in [`models/AuditLog.ts`](./models/AuditLog.ts)): `adminId` (ref `User`, indexed), `action` (`"approve" | "reject"`), `transactionId` (ref `Transaction`, indexed), `note`, `timestamp` (indexed), `createdAt`, `updatedAt`.

**Atomicity & Persistence Notes**:
- The application does **not** use `mongoose.startSession()` or `withTransaction()`.
- In MongoDB mode, debit balance updates use a conditional single-document update (`Account.findOneAndUpdate({ _id, balance: { $gte: amount } }, { $inc: { balance: -amount } })`) and credit updates use `Account.findByIdAndUpdate(id, { $inc: { balance: amount } })`, followed by separate `Transaction.create(...)` / `tx.save()` / `AuditLog.create(...)` operations.
- When `MONGODB_URI` is missing or MongoDB cannot be reached within the 2-second timeout in [`lib/db.ts`](./lib/db.ts), [`lib/services/ledger-service.ts`](./lib/services/ledger-service.ts) falls back to the in-memory store in [`lib/store.ts`](./lib/store.ts).

## Project Structure

```text
secure-ledger/
├── app/
│   ├── admin/                      # Auditor adjudication & analytics dashboard
│   ├── api/                        # App Router API routes (auth, account, transactions, admin)
│   ├── dashboard/                  # User banking ledger & visual analytics
│   ├── login/ & signup/            # Authentication pages
│   └── page.tsx                    # Landing page
├── components/                     # Charts, TransactionModal, TransactionTable, Navbar
├── lib/
│   ├── fraud-rules/                # Modular rules (high-amount, velocity, round-trip, new-recipient, odd-hours)
│   ├── services/ledger-service.ts  # MongoDB and in-memory fallback ledger/audit service
│   ├── auth.ts                     # NextAuth JWT configuration
│   ├── db.ts                       # Cached Mongoose connection helper
│   ├── rate-limit.ts               # In-memory registration rate limiter
│   └── store.ts                    # In-memory fallback store with pre-seeded demo data
├── models/                         # Mongoose schemas (User, Account, Transaction, AuditLog)
└── scripts/
    ├── seed.ts                     # MongoDB demo data seeder
    └── test-rules.ts               # Standalone fraud rules unit test suite
```

## Setup & Running Locally

### 1. Install Dependencies

```bash
git clone https://github.com/harshitp21/secure-ledger.git
cd secure-ledger
npm install
```

### 2. Configure Environment Variables

Copy [`.env.example`](./.env.example) to `.env.local`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/secureledger
NEXTAUTH_SECRET=secureledger_development_super_secret_jwt_key_2026_x89!
NEXTAUTH_URL=http://localhost:3000

ADMIN_EMAIL=harshit@secureledger.com
ADMIN_PASSWORD=123
```

- If you have a local MongoDB instance or MongoDB Atlas cluster, set `MONGODB_URI` and run the seed script below.
- If `MONGODB_URI` is omitted or unreachable, the app runs using the built-in pre-seeded in-memory store (`lib/store.ts`).

### 3. Seed MongoDB (when using MongoDB)

```bash
npm run seed
```

### 4. Run the Development Server & Rule Tests

```bash
# Run fraud rules unit tests
npx tsx scripts/test-rules.ts

# Start Next.js dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts

Demo logins are for local and demo use only.

| Name | Email | Password | Role | Source & Pre-Seeded Scenario |
| :--- | :--- | :--- | :--- | :--- |
| Harshit | `harshit@secureledger.com` | `123` | `admin` | `scripts/seed.ts` (uses `ADMIN_EMAIL` / `ADMIN_PASSWORD` if set) and `lib/store.ts` |
| Harshit (Admin) | `admin@secureledger.com` | `123` | `admin` | `lib/store.ts` (in-memory fallback alias only; not created by `scripts/seed.ts`) |
| Rahul Sharma | `rahul@example.com` | `User@123` | `user` | `scripts/seed.ts` & `lib/store.ts` — High Amount pending debit (₹1,25,000) |
| Priya Patel | `priya@example.com` | `User@123` | `user` | `scripts/seed.ts` & `lib/store.ts` — Round-Trip pending credit (₹47,900 after ₹48,000 debit) |
| Arjun Verma | `arjun@example.com` | `User@123` | `user` | `scripts/seed.ts` & `lib/store.ts` — New Recipient + Odd Hours pending debit (₹45,000) |
| Sneha Kapoor | `sneha@example.com` | `User@123` | `user` | `scripts/seed.ts` & `lib/store.ts` — Velocity Spike (5 rapid debits + 6th pending ₹8,500 debit) |

## Limitations and Known Tradeoffs

- **Non-durable in-memory fallback on serverless**: If `MONGODB_URI` is not configured or MongoDB is unreachable, `lib/services/ledger-service.ts` uses an in-memory store (`global.__secureLedgerStore` in `lib/store.ts`). On Vercel serverless functions, this state is per-instance and ephemeral: new signups, transactions, balance updates, and audit logs will not persist across cold starts or separate function instances.
- **In-memory rate limiting**: Registration rate limiting (`lib/rate-limit.ts` on `POST /api/auth/register`, 10 requests per 60s per `x-forwarded-for` IP) uses a process-local `Map`, which does not coordinate across serverless instances. NextAuth credential login (`/api/auth/[...nextauth]`) is not rate-limited.
- **Odd Hours timezone behavior**: `evaluateOddHoursRule` calls `txDate.getHours()`, which reads the server runtime's local timezone rather than the user's browser timezone. On Vercel, server time is UTC, so `00:00–04:59` evaluates against UTC unless `simulatedTimestamp` is explicitly passed.
- **Single-document atomicity only**: No `mongoose.startSession()` or `withTransaction()` multi-document transaction is used. Only debit balance decrements are guarded by conditional `findOneAndUpdate`; creating `Transaction` and `AuditLog` documents happens in separate writes.
- **Single currency**: All accounts, thresholds, and UI formatters assume `INR` (`₹`).
- **No real payments**: All accounts, balances, and transfers are simulated with no payment gateway, banking rail, or webhook integration.
- **No reversals or offsetting entries**: There is no endpoint or UI action to reverse or offset a completed transaction. Transactions have no edit or delete endpoints, while pending flagged transactions transition to `completed` or `rejected` upon admin adjudication.
- **50-transaction screening window**: `processTransaction` queries only the user's latest 50 transactions when evaluating velocity, round-trip, and new-recipient history.
- **Auth validation & fallback defaults**: Registration requires a minimum 3-character password (`app/api/auth/register/route.ts`), login requires at least 1 character (`lib/auth.ts`), and `next.config.mjs` / `lib/auth.ts` provide development fallback values if environment variables are unset.
