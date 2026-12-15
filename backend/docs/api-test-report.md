# ArihantCRM Backend — End-to-End API Test Report

- **Generated At**: 2026-12-14T12:27:56.124Z
- **Database Target**: MongoDB Atlas (`arihantcrm_test`)
- **Total Endpoints Tested**: 62
- **Passed**: 62
- **Failed**: 0
- **Average Response Time**: 164 ms

| # | Module | Method | Endpoint | Expected | Actual | Latency (ms) | Status |
|---|---|---|---|---|---|---|---|
| 1 | System | `GET` | `/api/v1/health` | 200 | 200 | 87 | PASS |
| 2 | Auth | `POST` | `/api/v1/auth/login` | 200 | 200 | 422 | PASS |
| 3 | Auth | `GET` | `/api/v1/auth/me` | 200 | 200 | 86 | PASS |
| 4 | Auth | `POST` | `/api/v1/auth/refresh` | 200 | 200 | 417 | PASS |
| 5 | Admin | `GET` | `/api/v1/admin/users` | 200 | 200 | 133 | PASS |
| 6 | Admin | `POST` | `/api/v1/admin/users` | 201 | 201 | 406 | PASS |
| 7 | Admin | `PATCH` | `/api/v1/admin/users/:id` | 200 | 200 | 223 | PASS |
| 8 | Admin | `GET` | `/api/v1/admin/roles` | 200 | 200 | 112 | PASS |
| 9 | Admin | `POST` | `/api/v1/admin/roles` | 201 | 201 | 163 | PASS |
| 10 | Admin | `PATCH` | `/api/v1/admin/roles/:id` | 200 | 200 | 146 | PASS |
| 11 | Admin | `GET` | `/api/v1/admin/config` | 200 | 200 | 80 | PASS |
| 12 | Admin | `PATCH` | `/api/v1/admin/config` | 200 | 200 | 147 | PASS |
| 13 | Admin | `GET` | `/api/v1/admin/audit-logs` | 200 | 200 | 145 | PASS |
| 14 | Leads | `POST` | `/api/v1/leads` | 201 | 201 | 253 | PASS |
| 15 | Leads | `GET` | `/api/v1/leads` | 200 | 200 | 113 | PASS |
| 16 | Leads | `GET` | `/api/v1/leads/:id` | 200 | 200 | 201 | PASS |
| 17 | Leads | `PATCH` | `/api/v1/leads/:id` | 200 | 200 | 301 | PASS |
| 18 | Leads | `PATCH` | `/api/v1/leads/:id/stage` | 200 | 200 | 193 | PASS |
| 19 | Leads | `GET` | `/api/v1/leads/pipeline` | 200 | 200 | 148 | PASS |
| 20 | Leads | `PATCH` | `/api/v1/leads/bulk/category` | 200 | 200 | 222 | PASS |
| 21 | Leads | `POST` | `/api/v1/leads/bulk/import` | 201 | 201 | 299 | PASS |
| 22 | Leads | `GET` | `/api/v1/leads/export/excel` | 200 | 200 | 149 | PASS |
| 23 | FollowUps | `POST` | `/api/v1/follow-ups` | 201 | 201 | 178 | PASS |
| 24 | FollowUps | `GET` | `/api/v1/follow-ups` | 200 | 200 | 161 | PASS |
| 25 | FollowUps | `PATCH` | `/api/v1/follow-ups/:id` | 200 | 200 | 143 | PASS |
| 26 | Vendors | `POST` | `/api/v1/vendors` | 201 | 201 | 133 | PASS |
| 27 | Vendors | `GET` | `/api/v1/vendors` | 200 | 200 | 109 | PASS |
| 28 | Vendors | `GET` | `/api/v1/vendors/:id` | 200 | 200 | 133 | PASS |
| 29 | Vendors | `PATCH` | `/api/v1/vendors/:id` | 200 | 200 | 121 | PASS |
| 30 | Orders | `POST` | `/api/v1/orders` | 201 | 201 | 207 | PASS |
| 31 | Orders | `GET` | `/api/v1/orders` | 200 | 200 | 141 | PASS |
| 32 | Orders | `GET` | `/api/v1/orders/:id` | 200 | 200 | 121 | PASS |
| 33 | Orders | `PATCH` | `/api/v1/orders/:id` | 200 | 200 | 137 | PASS |
| 34 | Orders | `PATCH` | `/api/v1/orders/:id/status` | 200 | 200 | 171 | PASS |
| 35 | Orders | `GET` | `/api/v1/orders/monitoring` | 200 | 200 | 147 | PASS |
| 36 | Orders | `POST` | `/api/v1/orders/bulk/import` | 201 | 201 | 144 | PASS |
| 37 | Orders | `GET` | `/api/v1/orders/export/excel` | 200 | 200 | 137 | PASS |
| 38 | Ledger | `POST` | `/api/v1/ledger/accounts` | 201 | 201 | 85 | PASS |
| 39 | Ledger | `GET` | `/api/v1/ledger/accounts` | 200 | 200 | 88 | PASS |
| 40 | Ledger | `GET` | `/api/v1/ledger/accounts/:id` | 200 | 200 | 127 | PASS |
| 41 | Ledger | `PATCH` | `/api/v1/ledger/accounts/:id` | 200 | 200 | 106 | PASS |
| 42 | Ledger | `POST` | `/api/v1/ledger/transactions` | 201 | 201 | 183 | PASS |
| 43 | Ledger | `GET` | `/api/v1/ledger/transactions` | 200 | 200 | 132 | PASS |
| 44 | Ledger | `GET` | `/api/v1/ledger/summary` | 200 | 200 | 104 | PASS |
| 45 | Ledger | `GET` | `/api/v1/ledger/accounts/:id/export/excel` | 200 | 200 | 188 | PASS |
| 46 | Ledger | `GET` | `/api/v1/ledger/accounts/:id/export/pdf` | 200 | 200 | 173 | PASS |
| 47 | Dashboard | `GET` | `/api/v1/dashboard` | 200 | 200 | 333 | PASS |
| 48 | Dashboard | `GET` | `/api/v1/dashboard/recent-activity` | 200 | 200 | 169 | PASS |
| 49 | Reports | `GET` | `/api/v1/reports/leads?format=json` | 200 | 200 | 104 | PASS |
| 50 | Reports | `GET` | `/api/v1/reports/orders?format=excel` | 200 | 200 | 166 | PASS |
| 51 | Reports | `GET` | `/api/v1/reports/ledger?format=pdf` | 200 | 200 | 183 | PASS |
| 52 | Communications | `POST` | `/api/v1/communications/send (WhatsApp)` | 201 | 201 | 181 | PASS |
| 53 | Communications | `POST` | `/api/v1/communications/send (Email)` | 201 | 201 | 131 | PASS |
| 54 | Communications | `POST` | `/api/v1/communications/send-bulk` | 200 | 200 | 154 | PASS |
| 55 | Communications | `POST` | `/api/v1/communications/webhooks/email-inbound` | 201 | 201 | 101 | PASS |
| 56 | Communications | `GET` | `/api/v1/communications/history` | 200 | 200 | 139 | PASS |
| 57 | Notifications | `GET` | `/api/v1/notifications` | 200 | 200 | 119 | PASS |
| 58 | Notifications | `PATCH` | `/api/v1/notifications/:id/read` | 200 | 200 | 102 | PASS |
| 59 | Notifications | `PATCH` | `/api/v1/notifications/read-all` | 200 | 200 | 142 | PASS |
| 60 | Leads | `DELETE` | `/api/v1/leads/:id` | 200 | 200 | 185 | PASS |
| 61 | Orders | `DELETE` | `/api/v1/orders/:id` | 200 | 200 | 102 | PASS |
| 62 | Auth | `POST` | `/api/v1/auth/logout` | 200 | 200 | 39 | PASS |
