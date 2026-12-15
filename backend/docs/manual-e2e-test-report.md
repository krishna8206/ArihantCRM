# ArihantCRM — Manual End-to-End UI Test & Data Entry Report

- **Tested At**: 2026-12-14T18:17:12+05:30
- **Environment**: `http://localhost:5173` (Frontend Vite) + `http://localhost:5000` (Backend Node/Express) + MongoDB Atlas (`arihantcrm`)
- **Account Used**: `admin@arihantcrm.com` (`Admin`)
- **Pre-Test Database Cleanup**: Cleared all existing transactional/test records (`Lead`: 7, `LeadActivityLog`: 13, `FollowUp`: 3, `Customer`: 4, `Vendor`: 1, `LedgerAccount`: 1, `CommunicationLog`: 3, `AuditLog`: 13, `RefreshToken`: 30, non-admin `User`: 2) and re-seeded `Admin`, `Roles`, and `SystemConfig`.
- **Console Errors / Warnings**: `0` errors, `0` warnings
- **Network Requests**: `166` XHR/fetch requests — all returned `200`, `201`, or `304` (`0` failed requests)

---

## Module-by-Module Results

| # | Module | Route(s) | Manual Entries & Actions Verified | Status |
|---|---|---|---|---|
| 1 | Auth & Navbar | `/login`, `/dashboard` | Logged in as `admin@arihantcrm.com`; opened Notification Bell popover inline (`0 unread`); opened & closed Change Password (`KeyRound`) modal | PASS |
| 2 | Role & Access / Users | `/admin/users` | Created user `Rohan Patel` (`rohan.patel@arihantengineering.com`, `9825011223`, `Lead Management User`, `Active`); verified 2 total users | PASS |
| 3 | Roles & Permissions | `/admin/roles` | Verified 5 roles (`Admin`, `Lead Management User`, `Ledger Management User`, `Management / Reporting User`, `Order Management User`) and permissions matrix | PASS |
| 4 | Company Setting | `/admin/settings` | Verified `Arihant Engineering Works`, `Stalled Lead Threshold (Hours): 72`, `Ledger Overdue Reminder (Days): 30`, categories, 8 stages, order statuses | PASS |
| 5 | Activity Log | `/admin/audit-logs` | Verified `USER_CREATED` and `USER_LOGIN` audit entries | PASS |
| 6 | Leads & Lead Detail | `/leads`, `/leads/:id` | Created `Vikram Mehta` (`Apex Heavy Industries`) and `Suresh Kulkarni` (`Bharat Precision Tools`); advanced Lead 1 from `Enquiry Received` to `Quotation Sent` (`1m` first response); scheduled follow-up for `2026-12-15` | PASS |
| 7 | Follow-Ups & Pipeline | `/follow-ups`, `/leads/pipeline` | Verified upcoming follow-up for `Vikram Mehta` (`15 Dec 2026`); verified pipeline counts (`Enquiry Received: 1`, `Quotation Sent: 1`) and `Avg pending` hours | PASS |
| 8 | Customer Directory | `/customers` | Verified auto-sync of `Vikram Mehta` and `Suresh Kulkarni`; manually added `Mahesh Desai` (`Shree Ganesh Engineering`, `Active`); verified 3 total records | PASS |
| 9 | Vendors | `/vendors` | Created `Mahalaxmi Steel & Alloys` (`Raw Material`) and `Precision Heat Treaters` (`Job Work`); opened `VendorDetailModal` and verified `Vendor-Wise Order History` & `WhatsApp & Email History` timeline | PASS |
| 10 | Orders & Conversion | `/orders`, `/orders/:id` | Converted Lead 1 to Order `ORD-2026-0001` (`₹4,50,000.00`, Delivery `15 Jan 2027`); verified Order Detail; verified row checkbox + `Bulk WA` / `Bulk Email` controls | PASS |
| 11 | Ledger & Transactions | `/ledger`, `/ledger/accounts/:id` | Created `Apex Heavy Industries` (`Customer`); recorded Debit `₹4,50,000.00` (`Invoice #AEW-001`) and Credit `₹1,50,000.00` (`Advance Payment NEFT`); verified balance `₹3,00,000.00 (Receivable)`; verified `Bulk WA` / `Bulk Email` controls | PASS |
| 12 | Dashboard Analytics | `/dashboard` | Verified KPIs (`Total Leads: 2`, `Avg Lead Response: 1m`, `Avg Time Spent / Lead: 6m`, `Total Orders: 1`, `Total Receivables: ₹3,00,000.00`) and all charts (`Stage-Wise Pending Duration (Hours)`, etc.) | PASS |
| 13 | Reports | `/reports` | Verified Lead Report, Order Report (`ORD-2026-0001`), and Ledger Report (`Account` + `Debit`/`Credit` Transaction Type filters) | PASS (with 1 UX note) |

---

## Observations & UX Note

- **Order Report Customer Filter vs. Lead-to-Order Company Name**:
  - On `/reports` -> `Order Report`, the `Customer` dropdown lists customer contact names (e.g., `Vikram Mehta`), while Lead-to-Order conversion pre-fills `Order.customerName` with the company name (`Apex Heavy Industries`). Filtering Order Report by `Vikram Mehta` (`?customerName=Vikram+Mehta`) returns `No records found` because `Order.customerName` holds `Apex Heavy Industries`.
