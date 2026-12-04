# Reflection — Plan vs. Actual

## Plan vs. Actual: What Changed and Why
My original Day 1 plan focused on building a clean, single-currency (PKR) Expense Splitter covering all 7 MVP requirements without overcomplicating the backend. That core plan stayed intact, with two practical adjustments during implementation:
- **Client-side `localStorage` instead of an external database:** Rather than spending time configuring external authentication and database policies under a tight 3-day schedule, I used structured `localStorage` persistence with a pre-seeded Demo Account (`Ali - Murree Trip`). This made testing instant and ensured the deployed link works reliably without external service downtime.
- **Simplifying the UI from a complex dashboard to 3 focused tabs:** Early on, I generated a feature-heavy dark-mode interface, but realized it felt bloated and harder to debug. Switching to a clean, light-mode 3-tab layout (`Balances & Settle Up`, `+ Add Expense`, `History`) made the user flow much clearer on both mobile and desktop screens.

## Where AI Helped Most
- **Boilerplate & Tailwind Layout:** AI saved significant time generating responsive forms, filter dropdowns, and card layouts in React and Tailwind CSS.
- **Algorithm Structuring:** Having AI draft the initial two-pointer greedy debt simplification function gave me a clean starting point that I could trace against my hand-calculated Murree Trip numbers.

## Where AI Misled Me
- **Over-complicating the First Draft:** When asked broadly to build the app, AI defaulted to a heavy, enterprise-style UI with unnecessary extras instead of prioritizing a clean, understandable MVP.
- **Subtle Edge Cases in Forms:** AI initially allowed the manual Settle Up form to default both Payer and Paid To to the same user, and used a flawed regex when formatting names from invited email addresses. Writing hand-calculated test cases and manually testing every form caught both issues before final submission.

## What I Would Do Differently Next Time
- **Write Automated Unit Tests First:** While I tested all 5 cases manually through the UI, adding a small Vitest test file for `splitEqually`, `calculateBalances`, and `simplifyDebts` would make regression testing faster whenever I edit calculation logic.
- **Start with Wireframes Before Any UI Prompting:** Sketching the exact 3-tab layout before asking AI for JSX prevented wasted time rewriting overly complex components.