# Implementation Plan, Architecture & Test Cases

## 1. Feature Breakdown & Time Estimates

| Task | Description | Priority | Estimate | Status |
| :--- | :--- | :--- | :--- | :--- |
| Project Setup & Schema | Initialize Vite + React + Tailwind CSS, define `localStorage` data schema | Must Have | 1.0 hr | Done |
| Money & Split Logic | Implement `toPaisa`, `splitEqually` with remainder rule, `calculateBalances`, `simplifyDebts` | Must Have | 1.5 hrs | Done |
| Auth & Group Management | Sign up, log in, log out, demo account loader, create group, invite by email/code | Must Have | 1.5 hrs | Done |
| Add / Edit / Delete Expense | Form with equal split checkboxes and custom exact split validation | Must Have | 2.0 hrs | Done |
| Balances & Settle Up | Net balance cards, simplified payments list, 1-click and manual settle up | Must Have | 1.5 hrs | Done |
| History & Filters | Combined expense & settlement log with member, category, and date filters | Must Have | 1.0 hr | Done |
| Deployment & Docs | Deploy to Vercel/Netlify, verify mobile layout, finalize `docs/` and `README.md` | Must Have | 1.5 hrs | Done |
| CSV Export / Category Charts | Optional stretch features if extra time remains after testing MVP | Nice to Have | 1.5 hrs | Deferred |

---

## 2. Data Model (ER Diagram)

```text
+------------------+       1:N (memberIds)       +------------------+
|      USERS       |---------------------------->|      GROUPS      |
+------------------+                             +------------------+
| PK id            |                             | PK id            |
|    name          |                             |    name          |
|    email         |                             |    inviteCode    |
|    password      |                             |    memberIds[]   |
+------------------+                             +------------------+
         |                                                |
         | 1:N (paidBy / from / to)                       | 1:N (groupId)
         v                                                v
+----------------------------------+     +----------------------------------+
|            EXPENSES              |     |           SETTLEMENTS            |
+----------------------------------+     +----------------------------------+
| PK id                            |     | PK id                            |
| FK groupId                       |     | FK groupId                       |
|    description                   |     | FK fromUserId                    |
|    amountPaisa (integer)         |     | FK toUserId                      |
|    date                          |     |    amountPaisa (integer)         |
|    category                      |     |    date                          |
| FK paidBy                        |     +----------------------------------+
|    splitType ('equal' | 'custom')|
|    splits: [{ userId,            |
|               amountPaisa }]     |
+----------------------------------+
3. Main User Flows
Flow A: Add Expense (Equal or Custom Split)
User selects an active group from the left sidebar and clicks the + Add Expense tab.

User enters Description, Amount (PKR), Date, Category, and selects Paid By.

User chooses Split Method:

Equal Split: Checks which group members share the bill; live preview displays each member's calculated PKR share.

Custom Exact Amounts: Types each member's exact PKR amount; live counter compares Entered vs Total.

User clicks Save Expense:

App converts amounts to integer paisa and verifies amountPaisa > 0 and sum(splits) === amountPaisa.

If invalid, an error banner appears and submission stops.

If valid, the expense is saved to localStorage, net balances recalculate, and the user returns to the Balances & Settle Up tab.

Flow B: Settle Up
User opens the Balances & Settle Up tab in an active group.

Under Suggested Payments (Simplified), the app displays the minimum transactions (e.g., Usman pays Ali -> PKR 4,000).

User either clicks Settle Up next to a suggested payment (1-click) or fills out the Record a Payment form manually (selecting Payer, Paid To, and Amount).

App creates a new settlements record, subtracts the settled amount from the debtor's owed balance and creditor's receivable balance, and updates the simplified payments list immediately.

4. Key Screen Wireframes
Screen 1: Login / Demo Screen
+-----------------------------------------------+
|  [Wallet Icon] Expense Splitter               |
|  Track shared hostel, trip, and group bills.  |
|                                               |
|  Email:    [ ali@example.com              ]   |
|  Password: [ •••••••••                    ]   |
|  [               Log In                   ]   |
|  -------------------------------------------  |
|  [   Use Demo Account (Ali - Murree Trip) ]   |
|           Don't have an account? Sign Up      |
+-----------------------------------------------+
Screen 2: Group Dashboard (Balances & Settle Up)
+-------------------------------------------------------------------------+
| [Logo] Expense Splitter                          Hi, Ali Khan  [Logout] |
+-------------------+-----------------------------------------------------+
| YOUR GROUPS       | Murree Trip                    [Code: MURREE26] [Copy]|
| > Murree Trip (3) | Members: Ali Khan, Sara Ahmed, Usman Tariq          |
|   Hostel Room (2) | [Add friend by email...              ] [Add Member] |
|                   +-----------------------------------------------------+
| [New group...   ] | [Balances & Settle Up] [+ Add Expense] [History (2)]|
| [+ Create Group ] +-----------------------------------------------------+
|                   | Member Net Balances                                 |
| JOIN VIA CODE     | +---------------+ +---------------+ +-------------+ |
| [MURREE26] [Join] | | Ali Khan      | | Sara Ahmed    | | Usman Tariq | |
|                   | | Gets PKR 5,000| | Owes PKR 1,000| | Owes 4,000  | |
|                   | +---------------+ +---------------+ +-------------+ |
|                   |                                                     |
|                   | Suggested Payments (Simplified)                     |
|                   | * Usman Tariq pays Ali Khan -> PKR 4,000 [Settle Up]|
|                   | * Sara Ahmed pays Ali Khan  -> PKR 1,000 [Settle Up]|
+-------------------+-----------------------------------------------------+
Screen 3: Add Expense Form
+-----------------------------------------------------+
| Add New Expense                                     |
| Description: [ Dinner at Monal   ] Amount: [ 4500 ] |
| Date: [ 2026-11-30 ] Category: [ Food ] Paid: [Ali] |
|                                                     |
| Split Method: [ Equal Split ] [ Custom Exact ]      |
| +-------------------------------------------------+ |
| | [x] Ali Khan                           PKR 1,500| |
| | [x] Sara Ahmed                         PKR 1,500| |
| | [x] Usman Tariq                        PKR 1,500| |
| +-------------------------------------------------+ |
| [ Save Expense ]                                    |
+-----------------------------------------------------+
5. Hand-Calculated Test Cases
+-------------------------------------------------------------------------+
| TC-01: Murree Trip Equal Split & Debt Simplification                    |
+-------------------------------------------------------------------------+
| Inputs:   Ali pays PKR 9,000 (Hotel), Sara pays PKR 3,000 (Fuel),       |
|           Usman pays PKR 0. Split equally 3 ways.                       |
| Expected: Total PKR 12,000 -> Share PKR 4,000 each.                   |
|           Usman pays Ali PKR 4,000; Sara pays Ali PKR 1,000.            |
| Result:   Pass — Exact balances and 2 simplified payments matched.      |
+-------------------------------------------------------------------------+

+-------------------------------------------------------------------------+
| TC-02: Uneven Paisa Remainder Distribution                              |
+-------------------------------------------------------------------------+
| Inputs:   Ali pays PKR 100 (10,000 paisa) split equally among 3 users.  |
| Expected: 10000 / 3 = 3333 rem 1 -> 3334, 3333, 3333 paisa.             |
|           Total = 10,000 paisa (exact PKR 100.00).                      |
| Result:   Pass — Zero paisa lost and sum equals total bill.             |
+-------------------------------------------------------------------------+

+-------------------------------------------------------------------------+
| TC-03: Custom Split Sum Mismatch Rejection                              |
+-------------------------------------------------------------------------+
| Inputs:   Total PKR 5,000. Custom shares: Ali 2,000 + Sara 2,500 +      |
|           Usman 0 = PKR 4,500.                                          |
| Expected: App rejects save and shows custom total vs. expense total.    |
| Result:   Pass — Form blocked saving and displayed exact mismatch.      |
+-------------------------------------------------------------------------+

+-------------------------------------------------------------------------+
| TC-04: Partial Settlement Update                                        |
+-------------------------------------------------------------------------+
| Inputs:   From TC-01 (Usman owes Ali PKR 4,000), Usman pays PKR 2,500.  |
| Expected: Usman balance becomes -1,500; Ali balance becomes +2,500.     |
|           Usman now owes Ali PKR 1,500; Sara still owes Ali PKR 1,000.  |
| Result:   Pass — Balances and suggested payments updated immediately.   |
+-------------------------------------------------------------------------+

+-------------------------------------------------------------------------+
| TC-05: Deleting an Expense Recalculates Balances                        |
+-------------------------------------------------------------------------+
| Inputs:   From TC-01, delete Sara's PKR 3,000 Fuel expense.             |
| Expected: Only PKR 9,000 Hotel remains -> PKR 3,000 share each.         |
|           Sara pays Ali PKR 3,000; Usman pays Ali PKR 3,000.            |
| Result:   Pass — Deleting expense cleanly recalculated all shares.      |
+-------------------------------------------------------------------------+