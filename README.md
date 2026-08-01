# 🏪 Merchant — Frontend

> The sleek, dark-themed React dashboard for the **Merchant wholesale management system**.

A full-featured management console to run a wholesale business: track **products, stock,
invoices, purchases, clients, suppliers, and expenses** — with role-based access, bilingual
**Arabic/English** support (full RTL), charts, and one-click Excel import.

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white&style=flat-square">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white&style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white&style=flat-square">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square">
  <img alt="React Router" src="https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white&style=flat-square">
  <img alt="TanStack Query" src="https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery&logoColor=white&style=flat-square">
  <img alt="Recharts" src="https://img.shields.io/badge/Recharts-3-22b8cf?style=flat-square">
  <img alt="i18next" src="https://img.shields.io/badge/i18next-25-26A69A?logo=i18next&logoColor=white&style=flat-square">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-Deployed-000000?logo=vercel&logoColor=white&style=flat-square">
</p>

---

## ✨ Highlights

- 🌙 **Beautiful dark UI** — glassmorphism cards, gradient borders, and smooth fade-in
  animations built on shadcn-style **Radix UI** primitives.
- 🌍 **Arabic + English** — instant language switch with automatic **RTL** layout and the
  **Cairo** typeface for Arabic.
- 🔐 **Role-based permissions** — every route is gated by the user's role, mirroring the
  backend permission model.
- 📊 **Live insights** — KPI cards and charts (Recharts) for sales, profit, and debt.
- 📥 **Excel import** — bulk-import clients, suppliers, and products straight from `.xlsx`.
- 🖨️ **Print-ready** — invoices and statements print cleanly to A4 in both languages.

## 🗺️ Pages

| Page | Route | What it does |
| --- | --- | --- |
| 📈 Dashboard | `/` | KPIs, sales trends, top products & clients |
| 📦 Products | `/products` | Catalog, pricing, per-warehouse stock, import |
| 🗂️ Categories | `/categories` | Category hierarchy (EN/AR) |
| 📏 Units | `/units` | Units of measure |
| 🏬 Warehouses | `/warehouses` | Locations and stock levels |
| 🤝 Clients | `/clients` | Customer list, balances, statements |
| 🚚 Suppliers | `/suppliers` | Vendor list, balances, statements |
| 🧾 Invoices | `/invoices` | Sales invoices, payments, voiding |
| 📥 Purchases | `/purchases` | Purchase orders, payments, voiding |
| 💸 Disbursements | `/disbursements` | Expense requests & approvals |
| 📊 Reports | `/reports` | Product / profit / debt reports |
| 👥 Users | `/users` | Staff accounts & roles |
| 🛡️ Roles | `/roles` | Permission sets per role |
| 🕵️ Audit Log | `/audit-log` | Full activity trail |

## 🧰 Tech Stack

- ⚛️ **React 19** + **TypeScript** (strict)
- ⚡ **Vite 7** for dev server & builds
- 🎨 **Tailwind CSS 3** + **Radix UI** primitives
- 🧭 **React Router 7** with route guards
- 🔄 **TanStack React Query** for server state & caching
- 📝 **react-hook-form** + **zod** for typed, validated forms
- 🌐 **i18next** / **react-i18next** (AR · EN, RTL-ready)
- 📈 **Recharts** for dashboards & reports
- 🔌 **axios** client with JWT auth & 401 handling
- 📄 **xlsx** for Excel import/export
- 🛢️ **Supabase JS** client (used alongside the API)

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- The backend API running locally (`http://localhost:3001`) — see
  [merchant backend](https://github.com/azizy5203/merchant-pro-backend)

### Install & run

```bash
npm install
npm run dev
```

That's it — the app opens at `http://localhost:5173` and proxies `/api`
requests to the local backend.

### Build & preview

```bash
npm run build    # type-check + production bundle in dist/
npm run preview  # serve the production build locally
```

### 🔧 Environment variables

Create a `.env` file (or set these in your hosting dashboard):

```env
VITE_API_URL=http://localhost:3001/api     # backend base URL
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> ⚠️ Only `VITE_`-prefixed variables are exposed to the browser bundle.

## 📜 Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server (HMR) |
| `npm run build` | Type-check with `tsc -b` and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint with ESLint |

## ☁️ Hosting & Deployment

The app is built for **Vercel** — `vercel.json` ships a SPA rewrite so all routes
(`/`, `/invoices`, …) fall back to `index.html`.

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Deploy:

1. Push to GitHub and import the repo on [vercel.com](https://vercel.com).
2. Set the environment variables (`VITE_API_URL`, `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY`) in the project settings.
3. Vercel auto-detects Vite → build command `npm run build`, output `dist/`.

## 🧩 Project Structure

```
src/
├── main.tsx                # React entry
├── App.tsx                 # Router + guards + providers
├── i18n.ts                 # i18next setup (AR/EN)
├── pages/                  # One folder per feature (dashboard, invoices, …)
├── components/
│   ├── ui/                 # Radix UI primitives (buttons, dialogs, tables…)
│   └── shared/             # Layout, sidebar, guards, data tables
├── contexts/AuthContext.tsx# Auth state + session
├── hooks/                  # Shared React hooks
├── lib/                    # api client, supabase, permissions, utils
├── locales/                # en.json · ar.json translations
└── assets/                 # Static assets
```

## 🔗 Related

- **Backend API** — [merchant-pro-backend](https://github.com/azizy5203/merchant-pro-backend) (NestJS + Prisma + PostgreSQL)
