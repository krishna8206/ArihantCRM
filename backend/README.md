# ArihantCRM — Backend (Node.js + Express + MongoDB)

End-to-end backend for **Arihant Engineering Works** Customised Business Management Software.

## Features
- **Authentication & RBAC**: JWT access + refresh token rotation, 6 role presets, and per-module granular permissions (`View`, `Add`, `Edit`, `Delete`, `Export`, `Manage`).
- **Lead Management System**: Full lifecycle, configurable categories, 8-stage pipeline with automatic response-time & stage-duration tracking, stalled-lead detection, follow-up reminders, and Excel bulk import/export.
- **Order & Vendor Management**: Customer orders, vendor directory & order history, 7-status workflow, delayed-order monitoring, and Excel bulk import/export.
- **Ledger Management System**: Customer & Vendor accounts, atomic debit/credit/payment transactions with running balances, receivables/payables summaries, and PDF/Excel statement exports.
- **Centralised Dashboard, KPIs & Reports**: Consolidated analytics, chart-ready trends, 9 KPIs, and multi-filter performance reports.
- **Notifications & Cron Jobs**: Automated reminders for upcoming/overdue follow-ups, stalled leads, delayed orders, and ledger balances.
- **WhatsApp & Email Integrations**: Provider-agnostic dispatch, bulk messaging, inbound association, and unified communication history.

## Quick Start
1. Copy `.env.example` to `.env` and configure `MONGODB_URI` and secrets.
2. Install dependencies: `npm install`
3. Seed initial roles, system config, and Super Admin: `npm run seed`
4. Start development server: `npm run dev`
5. Open Swagger API docs at `http://localhost:5000/api-docs`
6. Run automated tests: `npm test`
