# Expense Splitter Web App (DI-322 Assignment 06)

A responsive Expense Splitter web application built with React, Vite, and Tailwind CSS. Friends, hostel roommates, and trip groups can create accounts and shared groups, log expenses in PKR using integer paisa arithmetic, split bills equally or by exact custom amounts, simplify debts into minimum payments, settle balances, and filter transaction history.

---

## Live URL & Demo Credentials

- **Deployed App:** https://webtech-assignment01.vercel.app/
- **Storage Key:** Browser `localStorage` under `expense_splitter_v1_data` (with automatic fallback to demo seed data if storage is empty or corrupted)
- **One-Click Demo Account:** Click **"Use Demo Account (Ali - Murree Trip)"** on the login screen to load pre-populated **Murree Trip** and **Hostel Room 12** data
- **Demo Login Email:** `ali@example.com`
- **Demo Login Password:** `password123`

---

## Tech Stack & Project Structure

- **Frontend Framework:** React 18 with functional components and hooks (`useState`, `useEffect`, `useMemo`)
- **Build Tool & Styling:** Vite, Tailwind CSS, and `lucide-react` icons
- **Money & Calculation Engine:** Integer paisa conversion (`PKR * 100`), deterministic remainder distribution, net balance calculation, and two-pointer greedy debt simplification
- **Typical Files:**
  - `src/App.jsx` (or `ExpenseSplitterApp.jsx`) — Auth screen, sidebar group switcher, 3 main workspace tabs, expense form, balance/settlement logic, and history filters
  - `src/main.jsx` & `src/index.css` — React entry point and Tailwind CSS styles
  - `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js` — Dependencies and build configuration
  - `docs/01-approach.md` to `docs/04-reflection.md` — Design decisions, plan/wireframes/test cases, AI interaction log, and reflection

---

## Core Math & Calculation Rules

1. **Integer Paisa Conversion (`toPaisa`):** Every PKR input is converted to whole paisa using `Math.round(Number(amount) * 100)` so floating-point decimal errors (`0.1 + 0.2`) do not corrupt calculations.
2. **Equal Split & Remainder Handling (`splitEqually`):**
   - Divides `totalPaisa` across selected member IDs using `Math.floor(totalPaisa / count)`.
   - Calculates `remainder = totalPaisa - baseShare * count`.
   - Sorts selected member IDs deterministically and gives `+1` paisa to the first `remainder` members so the sum of all shares always equals `totalPaisa`.
3. **Custom Split Validation:** Converts each entered member amount to paisa and checks that every split is non-negative and that the sum of splits matches the total expense paisa (`sumPaisa === totalPaisa`).
4. **Dynamic Net Balances (`calculateBalances`):** Computes each member's net position from expenses (`paid` vs. `owed` split shares) and settlements (`sent` vs. `received`), recalculating automatically whenever an expense or settlement is added, edited, or deleted.
5. **Debt Simplification (`simplifyDebts`):** Separates negative balances (**Debtors**) and positive balances (**Creditors**), sorts both descending, and pairs largest debtor with largest creditor until all balances settle with the minimum number of transfers.

---

## A to Z Features & Button-by-Button Guide

### 1. Authentication Screen (Sign Up, Log In, Demo Access)

- **Mode Toggle (`Log In` / `Sign Up`):**
  - Switches the form between signing into an existing account and creating a new user account.
- **Email & Password Inputs:**
  - Accepts user credentials (`email` and `password`, plus `name` when signing up).
- **Primary Submit Button (`Log In` / `Sign Up`):**
  - **On `Log In`:** Checks matching user credentials in state/storage, sets the active session user, and opens the main app workspace. Shows an error message if credentials are invalid or missing.
  - **On `Sign Up`:** Validates name, email, and password; creates a new user record in `users`; saves to `localStorage`; logs the new user in immediately.
- **Demo Account Button (`Use Demo Account (Ali - Murree Trip)`):**
  - Ensures demo users, groups (**Murree Trip** and **Hostel Room 12**), sample expenses, and sample settlements are loaded, logs in as **Ali** (`ali@example.com`), and opens the group dashboard immediately.

### 2. Top Navigation Bar

- **App Title / Brand Area:**
  - Displays the **Expense Splitter** header and active workspace context.
- **Current User Badge:**
  - Shows the logged-in user's name so you can confirm which account is active.
- **Logout Button (`Logout`):**
  - Clears the active logged-in session and returns to the authentication screen while keeping saved `localStorage` data intact.

### 3. Left Sidebar — Groups, Creation & Invite Codes

- **Group List Items (e.g., `Murree Trip`, `Hostel Room 12`):**
  - Clicking a group name switches `activeGroupId` to that group, updating member balances, suggested settlements, expense form members, and history logs for that group.
- **New Group Name Input + Create Button (`+ Create Group`):**
  - Creates a new group containing the current user as an initial member, generates a shareable invite code, saves to `localStorage`, and switches to the newly created group.
- **Invite Code / Join Group Input + Join Button (`Join`):**
  - Looks up a group matching the entered invite code (or `?join=CODE` link), adds the current user to `memberIds` if not already a member, and opens that group.

### 4. Active Group Header — Member Management & Share Link

- **Group Title & Member Chips:**
  - Displays the active group's name and all current members in the group.
- **Add Member by Email Input + Add Button (`Add Member`):**
  - Finds an existing user by email or creates a formatted member profile from the email prefix, checks for duplicates (`memberIds.includes(user.id)`), and adds the member to the active group.
- **Copy Invite Code / Share Link Button (`Copy`):**
  - Copies the group's invite code or invite URL to the clipboard and shows visual confirmation so friends can join easily.

### 5. Workspace Tabs

- **Tab 1 (`Balances & Settle Up`):**
  - Shows each group member's net balance (`Gets back` / positive vs. `Owes` / negative in PKR), simplified **Suggested Payments**, one-click settlement buttons, and the manual **Record a Payment** form.
- **Tab 2 (`+ Add Expense`):**
  - Opens the expense creation/editing form with description, total PKR amount, date, category, `Paid By` selector, and `Equal Split` / `Custom Exact` controls.
- **Tab 3 (`History`):**
  - Displays chronological expenses and settlements for the active group with filter controls and **Edit** / **Delete** actions on expenses.

### 6. Add / Edit Expense Form — Every Field & Button

- **Description Input:**
  - Stores what the expense was for (for example, `Hotel Booking`, `Motorway Fuel`, or `Dinner`).
- **Amount (PKR) Input:**
  - Accepts the total bill amount in PKR and converts it to integer paisa (`toPaisa`) for exact math.
- **Date Picker:**
  - Sets the expense date (`YYYY-MM-DD`).
- **Category Selector:**
  - Assigns a category (such as `Accommodation`, `Travel`, `Food`, `Utilities`, or `General`) used in history display and category filtering.
- **Paid By Dropdown:**
  - Selects which group member paid the full bill upfront.
- **Split Mode Toggle (`Equal Split` vs. `Custom Exact`):**
  - **Equal Split:** Shows member checkboxes; checking/unchecking members updates which users share the bill and previews each person's exact PKR share live (including deterministic `+1` paisa remainder allocation).
  - **Custom Exact:** Shows a numeric PKR input next to each member so you can enter exact custom shares, alongside a live comparison of entered total vs. expense total.
- **Save / Update Expense Button (`Save Expense` / `Update Expense`):**
  - Validates that description is non-empty, total paisa is greater than `0`, at least one member is selected, and (for custom splits) the sum of custom shares equals the total expense in paisa.
  - Adds a new expense or updates an existing expense being edited, saves to `localStorage`, recalculates all balances, and switches back to `Balances & Settle Up`.
- **Cancel Edit Button (`Cancel` — visible when editing an expense):**
  - Discards edit changes, resets `editingExpenseId` and form fields, and returns to normal add/history mode.

### 7. Balances & Settle Up — Every Button & Action

- **Member Net Balance Cards:**
  - Shows each member's name and current net balance formatted in PKR (`formatPKR`), indicating whether they are owed money or owe money.
- **Suggested Payments List & One-Click `Settle Up` Button:**
  - Lists the simplified payments (`Debtor -> Creditor : Amount in PKR`).
  - Clicking **`Settle Up`** next to a suggested payment records a settlement entry for that exact payer, payee, and paisa amount, immediately updating member balances and removing or reducing that suggested payment.
- **Manual Payment Form (`Payer` dropdown, `Paid To` dropdown, `Amount (PKR)` input, and `Record Payment` button):**
  - Lets users log a partial or custom repayment between two different members.
  - Validates that `Payer !== Paid To` and amount is greater than `0`, appends a settlement record, saves to `localStorage`, and refreshes balances.

### 8. History Tab — Filters, Edit & Delete Buttons

- **Member Filter Dropdown:**
  - Filters shown history items to transactions involving the selected member (as payer, split participant, or settlement sender/receiver).
- **Category Filter Dropdown:**
  - Filters expense items to the selected category.
- **Date Filter Input:**
  - Filters items matching the chosen date.
- **Clear Filters Button (`Clear`):**
  - Resets member, category, and date filters back to showing all group activity.
- **Expense `Edit` Button:**
  - Loads that expense's values (description, amount, date, category, payer, split type, and member shares) into the form in edit mode (`editingExpenseId`) so saving updates the existing record instead of creating a duplicate.
- **Expense `Delete` Button:**
  - Removes the selected expense from `expenses`, saves to `localStorage`, and immediately recalculates member net balances and simplified settlements.

---

## Local Setup & Deployment Steps

1. Clone the repository and open the project folder:
   ```bash
   https://github.com/Sharoz990/webtech-assignment06
   cd webtech-assignment06
