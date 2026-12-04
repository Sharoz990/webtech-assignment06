# 01 - Approach & Design Decisions

*(Fill in your own reasoning and two options considered for each section before committing.)*

## 1. Understanding the Problem
- **Target Users:** Hostel roommates, university friends on trips, and colleagues sharing lunch expenses.
- **Assumptions & Scope:** Single currency (PKR) with integer paisa precision; client-side persistence for fast offline-capable MVP testing.

## 2. Breaking It Down
1. Data model & integer paisa math helpers (`toPaisa`, `splitEqually`, `simplifyDebts`)
2. Authentication & Group management (create group, invite via email or code)
3. Add/Edit/Delete expenses (equal and custom exact split validation)
4. Balances dashboard, Settle Up flow, and History filters

## 3. Data Model
- Entities: `users`, `groups`, `expenses` (with embedded `splits`), and `settlements`.
- Balances are computed dynamically from expenses and settlements rather than stored as mutable fields so edits and deletions never cause drift.

## 4. Money and Calculation Logic
- Stored as integer **paisa** (`PKR * 100`) to avoid JavaScript IEEE-754 floating-point rounding bugs.
- Remainder paisa in uneven splits (e.g., PKR 100 split 3 ways = 3334, 3333, 3333 paisa) is assigned deterministically by sorted member ID.
- Debt simplification uses a greedy two-pointer matching between sorted net debtors and net creditors.

## 5. AI Strategy
- Used AI to scaffold React + Tailwind UI components and verify edge cases against hand-calculated test cases.

## 6. Risks
- Preventing custom splits that do not sum to the total expense amount via strict pre-save validation.
