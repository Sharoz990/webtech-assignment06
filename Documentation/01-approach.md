# Approach & Design Decisions — Expense Splitter Web App

## 1. Understanding the Problem

### Target Users & Use Cases
This app is built for small, everyday groups of friends, roommates, and coworkers in Pakistan who share expenses regularly. Specifically:
- **Hostel Roommates:** Splitting monthly room rent, electricity/internet bills, and shared groceries.
- **Friends on Trips:** Tracking hotel bookings, fuel, tolls, and restaurant meals on weekend trips (such as a Murree or northern areas trip).
- **Office / University Colleagues:** Splitting daily lunch orders or group gifts where one person pays the rider and others pay them back later.

### Assumptions & Out of Scope
- **Assumptions:**
  - All expenses within a group use a single currency (PKR).
  - Users have basic internet access to load the web app, though once loaded, data persists locally in their browser.
  - Group members trust each other to enter honest amounts, as there is no payment gateway integration verifying bank transfers.
- **Out of Scope (and Why):**
  - **Multi-currency conversion:** Excluded because our target users (local hostel students and trip groups) transact strictly in PKR, and adding live exchange rates adds unnecessary complexity for a 3-day MVP.
  - **Real money transfers (Easypaisa/JazzCash/Raast integration):** Excluded because payment APIs require business registration and paid merchant accounts, whereas only free-tier tools are allowed.
  - **Receipt OCR scanning:** Marked as a stretch goal in the prompt; excluded from our core MVP to keep focus on rock-solid split calculations and clean UX.

---

## 2. Breaking It Down

### Build Order & Reasoning
I broke the project into four logical layers and built them in dependency order:
1. **Core Calculation & Money Logic (`toPaisa`, `splitEqually`, `calculateBalances`, `simplifyDebts`):** Built first because every screen depends on accurate math. Testing pure JavaScript functions before building UI prevented bugs from hiding behind forms.
2. **Authentication & Group Management:** Built second so expenses always belong to an authenticated user and a valid group with member IDs.
3. **Expense Entry & Validation (Equal + Custom Exact Split):** Built third once groups and members existed.
4. **Balances Dashboard, Settle Up & Filtered History:** Built last as the read/reporting layer on top of recorded expenses and settlements.

### Riskiest Parts & How I Handled Them First
- **Floating-point rounding errors & uneven splits:** JavaScript handles decimals poorly (e.g., `0.1 + 0.2 !== 0.3`), and dividing odd amounts like PKR 100 among 3 people leaves leftover paisa. I solved this first by converting all PKR inputs into integer paisa (`Math.round(amount * 100)`) and writing unit checks before touching the UI.
- **Debt simplification logic:** Reducing multiple overlapping debts into the fewest payments can easily drop or duplicate money if not careful. I wrote out the Murree Trip example by hand first and verified that the sum of net balances always equals zero before and after simplification.

---

## 3. Data Model

### Entities & Relationships
The application uses four core collections stored under a single structured state object (`expense_splitter_v1_data`):
- **Users (`users`):** `{ id, name, email, password }` — Represents registered accounts.
- **Groups (`groups`):** `{ id, name, inviteCode, memberIds: [] }` — A group references multiple user IDs via `memberIds` (many-to-many relationship between users and groups).
- **Expenses (`expenses`):** `{ id, groupId, description, amountPaisa, date, category, paidBy, splitType, splits: [{ userId, amountPaisa }] }` — Belongs to one group (`groupId`), paid by one user (`paidBy`), and contains an array of individual member shares (`splits`).
- **Settlements (`settlements`):** `{ id, groupId, fromUserId, toUserId, amountPaisa, date }` — Records a direct repayment from one member to another within a group.

### Stored Balances vs. Dynamic Calculation
- **Option A — Store running balances on each group member record:** Fast to read, but every time an expense is edited or deleted, we have to reverse the old math and apply the new math. A single bug permanently corrupts the stored balance.
- **Option B — Calculate balances dynamically from expenses and settlements (Chosen):** Whenever the group state renders, `calculateBalances()` loops through the group's expenses and settlements to compute each member's net balance (`paid - owed + settledPaid - settledReceived`). Since a typical group has fewer than 500 transactions, recalculation takes less than 1 millisecond, and editing or deleting an expense automatically updates all balances with zero risk of data drift.

---

## 4. Money and Calculation Logic

### Storing Money: Integers in Paisa vs. Floats
- **Option A — JavaScript `Number` floats (e.g., `33.33`):** Easy to display, but causes cumulative precision drift when adding and subtracting many splits.
- **Option B — Integer Paisa (`PKR * 100`) (Chosen):** Every PKR amount entered by the user is immediately converted using `Math.round(Number(amount) * 100)`. All additions, subtractions, split validations, and debt simplifications run strictly on whole integers, and values are only divided by `100` inside `formatPKR()` for display.

### Handling Remainder Paisa Fairly
When PKR 100 (`10,000` paisa) is split equally among 3 members:
- Base share: `Math.floor(10000 / 3) = 3333` paisa (PKR 33.33)
- Remainder: `10000 - (3333 * 3) = 1` paisa
- **Rule:** Member IDs involved in the split are sorted alphabetically (`[...memberIds].sort()`), and the first `remainder` members receive `+1` paisa (`3334, 3333, 3333` paisa, totaling `10,000` paisa).
- **Is it fair?** Sorting by `userId` makes the result 100% deterministic (re-rendering or editing never shifts the extra paisa randomly), and the maximum possible difference between any two members is 1 paisa (PKR 0.01), which is practically negligible while guaranteeing that the sum of splits always equals the exact total bill.

### Debt Simplification Algorithm
To minimize the number of payments required to settle a group:
1. Compute each member's **net balance** (`total paid + settlements sent - total owed - settlements received`).
2. Separate members with negative balances into a **Debtors** list (storing positive debt amounts) and members with positive balances into a **Creditors** list. Ignore members with `0` balance.
3. Sort both lists in **descending order** by amount.
4. Use two pointers (`i` for largest debtor, `j` for largest creditor): match `payAmount = Math.min(debtors[i].amount, creditors[j].amount)`, record the payment `debtors[i] -> creditors[j]`, subtract `payAmount` from both, and advance whichever pointer hits `0`.

**Worked Example (Murree Trip):**
- Ali pays PKR 9,000 (Hotel), Sara pays PKR 3,000 (Fuel), Usman pays PKR 0. Total = PKR 12,000.
- Split equally 3 ways = PKR 4,000 share each.
- Net balances:
  - Ali: `9,000 - 4,000 = +5,000` (Creditor)
  - Sara: `3,000 - 4,000 = -1,000` (Debtor)
  - Usman: `0 - 4,000 = -4,000` (Debtor)
- Sorted Debtors: `[Usman: 4,000, Sara: 1,000]`. Sorted Creditors: `[Ali: 5,000]`.
- Step 1: Match Usman (`4,000`) with Ali (`5,000`) -> **Usman pays Ali PKR 4,000**. Usman becomes `0`; Ali has `1,000` left.
- Step 2: Match Sara (`1,000`) with Ali (`1,000`) -> **Sara pays Ali PKR 1,000**. Both become `0`.
- Result: 2 payments instead of separate per-expense transfers.

---

## 5. AI Strategy

### Division of Work
- **Designed & Verified Myself:** Problem scope, entity schema, integer paisa rounding rule, hand-calculated test cases, and overall UI workflow (keeping the app simple with 3 clear tabs).
- **Delegated to AI (Gemini):** Scaffolding the React + Vite + Tailwind CSS project structure, writing boilerplate JSX forms, and styling responsive cards/tables.

### Giving Context & Verifying Output
- **Providing Context:** Instead of asking AI to "build an expense splitter" in one vague prompt, I provided my exact data schema (`users`, `groups`, `expenses`, `settlements`), required function signatures (`splitEqually`, `calculateBalances`, `simplifyDebts`), and specific edge cases (custom split sum validation).
- **Verification Process:**
  - Ran all 5 hand-calculated test cases through the UI and checked net balances after every action.
  - Inspected every function touching money (`toPaisa`, `splitEqually`, `simplifyDebts`) line by line to ensure no floating-point division leaked into state storage.
  - Tested mobile responsiveness using browser DevTools (375px width) to confirm forms and buttons stack cleanly.

---

## 6. Risks & Mitigation Plan

### Technical Risks
- **Browser `localStorage` clearing or corrupted JSON:** Wrapped `localStorage.getItem` in a `try/catch` block with a clean fallback to `getDemoData()` so the app never crashes on corrupted storage, and included a one-click Demo Account button for instant testing.
- **AI-introduced UI complexity or dead dependencies:** Initially, AI generated an overly heavy dark-mode dashboard with extra charts and complex state. I rejected that version and simplified the code to a clean single-file component structure using only React state and Tailwind CSS so I understand every line.
- **Custom split decimal mismatch:** Users entering decimals like `333.33` + `333.33` + `333.34` could fail strict float equality. Converting each input with `toPaisa()` before summing (`sumPaisa !== totalPaisa`) prevents false rejections.

### Product Risks
- **Invalid Custom Splits:** If a user enters custom amounts that do not add up to the total bill, balances would become unbalanced. Mitigation: Real-time counter showing `Entered: PKR X / PKR Y` plus a hard validation check in `handleSaveExpense` that blocks saving until they match.
- **Editing or Deleting Shared Expenses:** Deleting an expense silently could confuse members. Mitigation: Dynamic recalculation immediately updates all net balances and simplified payments, and only members inside the group can view or modify group expenses.
- **Duplicate Member Invites:** Adding an email already in the group could duplicate their share. Mitigation: `handleAddMemberByEmail` checks `activeGroup.memberIds.includes(user.id)` first and shows a clear notification instead of adding a duplicate.