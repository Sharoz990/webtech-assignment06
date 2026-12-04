# Expense Splitter Web App (DI-322 Assignment 06)

A clean, responsive Expense Splitter web application built with React, Vite, and Tailwind CSS. Friends sharing hostel rent, trip costs, or daily meals can log expenses, split bills equally or by exact custom amounts, and see the minimum number of payments required to settle everyone's balances.

## Live URL
- **Deployed App:** `<Yahan apna Vercel ya Netlify ka live link paste karein>`

## Test / Demo Account
- **One-Click Login:** Click **"Use Demo Account (Ali - Murree Trip)"** on the login screen to load pre-populated Murree Trip and Hostel Room 12 data.
- **Email:** `ali@example.com`
- **Password:** `password123`

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Persistence:** Browser `localStorage` (`expense_splitter_v1_data`)
- **Hosting:** Vercel / Netlify (Free Tier)

## Features Implemented (MVP)
1. **Accounts:** Sign up, log in, log out, and instant demo account access.
2. **Groups:** Create groups, switch between groups, add members by email, or join using a shareable invite code/link.
3. **Add / Edit / Delete Expenses:** Supports Equal Split (with deterministic integer paisa remainder handling) and Custom Exact Split (with strict total validation).
4. **Balances & Debt Simplification:** Dynamically calculates each member's net balance and computes the fewest transactions needed to settle up.
5. **Settle Up:** One-click settle up from suggested payments or manual payment recording.
6. **History & Filters:** Filter expenses and settlements by member, category, and date.

## Local Setup Steps
1. Clone the repository and open the project directory:
   ```bash
   git clone <your-private-repo-url>
   cd webtech-assignment06