# AI Interaction Log

This log documents 16 key AI interactions used during the planning, development, debugging, and verification of the Expense Splitter web app.

---

### Interaction 01 — Clarifying Assignment Scope & Deliverables
- **Tool:** Gemini
- **Prompt:** "Read the attached assignment PDF carefully and break down all required features, documents, and GitHub commit rules."
- **Response Summary:** Listed the 7 MVP features, 4 required docs in `docs/`, `README.md` requirements, private repo name `webtech-assignment06`, collaborator `syedrizwan-ali`, and commit-before-code rule.
- **Accepted / Changed / Rejected:** Accepted the checklist and used it to organize Day 1 planning before writing application code.
- **Verification:** Cross-checked every bullet directly against pages 1–5 of the assignment PDF.

### Interaction 02 — Choosing Tech Stack & Storage Strategy
- **Tool:** Gemini
- **Prompt:** "Compare using Supabase backend vs browser localStorage with React and Vite for a 3-day Expense Splitter MVP."
- **Response Summary:** Highlighted that Supabase provides cloud auth/DB but requires environment setup, email confirmation config, and RLS policies, whereas `localStorage` allows zero-setup persistence and instant demo account testing.
- **Accepted / Changed / Rejected:** Accepted React + Vite + Tailwind CSS with `localStorage` so the deployed app works reliably on any browser without free-tier pause issues.
- **Verification:** Verified that all 7 MVP features (including signup/login, groups, invites, and persistence across page reloads) work cleanly with `localStorage`.

### Interaction 03 — Designing Integer Paisa Arithmetic
- **Tool:** Gemini
- **Prompt:** "Write JavaScript helper functions to convert PKR amounts to integer paisa and split an amount equally among sorted member IDs without losing remainder paisa."
- **Response Summary:** Provided `toPaisa(amount)` using `Math.round(Number(amount) * 100)` and `splitEqually(totalPaisa, memberIds)` using `Math.floor` plus deterministic remainder assignment.
- **Accepted / Changed / Rejected:** Accepted the logic and added `formatPKR()` to format integer paisa back into clean PKR strings.
- **Verification:** Tested with hand-calculated TC-02 (`10,000` paisa / 3 = `3334, 3333, 3333`).

### Interaction 04 — Implementing Greedy Debt Simplification
- **Tool:** Gemini
- **Prompt:** "Write a JavaScript function `simplifyDebts(netBalances)` that takes a map of userId to net balance in paisa and returns the smallest list of payments."
- **Response Summary:** Generated a two-pointer greedy algorithm that separates debtors and creditors, sorts both descending, and matches largest debtor with largest creditor.
- **Accepted / Changed / Rejected:** Accepted the function and verified that zero-balance members are skipped.
- **Verification:** Tested against the PDF's Murree Trip example (TC-01): Ali `+5000`, Sara `-1000`, Usman `-4000` produced exactly 2 payments.

### Interaction 05 — [AI Mistake #1] Over-Engineered Dark SaaS UI
- **Tool:** Gemini
- **Prompt:** "Build a complete React Expense Splitter web app following the assignment requirements."
- **Response Summary:** AI generated a very heavy, dark-mode SaaS interface with complex analytics charts, multi-step modals, and advanced styling that looked overly corporate rather than a student-built project.
- **Accepted / Changed / Rejected:** **Rejected** the heavy dark-mode UI. Asked AI to rebuild a simpler, cleaner light-mode 3-tab interface (`Balances & Settle Up`, `+ Add Expense`, `History`) that I could easily read, explain, and maintain myself.
- **Verification:** Reviewed the simplified `App.jsx` line by line to ensure every state variable and handler was clear and straightforward.

### Interaction 06 — Authentication & Demo Account Seeding
- **Tool:** Gemini
- **Prompt:** "Add Sign Up, Log In, Log Out, and a 1-click Demo Account button that pre-loads the Murree Trip example with Ali, Sara, and Usman."
- **Response Summary:** Created `getDemoData()` with `ali@example.com`, `sara@example.com`, and `usman@example.com`, plus login/signup form validation and `localStorage` session persistence.
- **Accepted / Changed / Rejected:** Accepted, and added a guard in `handleDemoLogin()` so clicking the demo button restores demo users if `localStorage` was cleared.
- **Verification:** Tested signing up a new user, logging out, logging back in, and clicking the Demo Account button.

### Interaction 07 — Group Creation & Shareable Invite Codes
- **Tool:** Gemini
- **Prompt:** "Implement group creation, adding members by email, and joining a group via a 6-character invite code or copied share link."
- **Response Summary:** Added `handleCreateGroup`, `handleAddMemberByEmail`, `handleJoinByCode`, and clipboard copy for `?join=CODE`.
- **Accepted / Changed / Rejected:** Accepted, and added duplicate-member checking in `handleAddMemberByEmail` so an existing member cannot be added twice.
- **Verification:** Created a new group, copied its code (`ROOM12`), logged in as another user, and joined the group using the code.

### Interaction 08 — [AI Mistake #2] Auto-Creating User Name Typo on Email Invite
- **Tool:** Gemini
- **Prompt:** "Review `handleAddMemberByEmail` when inviting an email address that has not signed up yet."
- **Response Summary:** When auto-creating a placeholder user from an email like `hamza.ali@example.com`, the regex used `/ \w/g` instead of `/\b\w/g`, leaving the first letter lowercase (`hamza Ali`).
- **Accepted / Changed / Rejected:** **Changed** the regex to `/\b\w/g` so both first and last initials capitalize properly (`Hamza Ali`).
- **Verification:** Invited `hamza.ali@example.com` in the UI and confirmed the member chip displayed `Hamza Ali`.

### Interaction 09 — Equal Split Member Selection Checkboxes
- **Tool:** Gemini
- **Prompt:** "In the Add Expense form, let the user select which group members are included in an equal split and preview each person's PKR share live."
- **Response Summary:** Added checkboxes for each group member in `splitType === 'equal'` with a live call to `splitEqually(totalInputPaisa, selectedMembers)`.
- **Accepted / Changed / Rejected:** Accepted with a validation check ensuring `selectedMembers.length > 0` before saving.
- **Verification:** Unchecked one member on a PKR 3,000 bill for 3 people and confirmed the remaining two members previewed PKR 1,500 each.

### Interaction 10 — Custom Exact Split Validation
- **Tool:** Gemini
- **Prompt:** "Add Custom Exact Amounts split mode that shows a live sum comparison and blocks form submission if the custom amounts do not equal the total expense."
- **Response Summary:** Added per-member numeric inputs, a live `Entered: PKR X / PKR Y` status indicator, and a check comparing `sumPaisa !== totalPaisa`.
- **Accepted / Changed / Rejected:** Accepted. Using integer paisa comparison avoided decimal mismatch bugs.
- **Verification:** Tested TC-03 by entering PKR 2,000 + PKR 2,500 for a PKR 5,000 expense and verified the error banner appeared.

### Interaction 11 — Editing & Deleting Existing Expenses
- **Tool:** Gemini
- **Prompt:** "Add Edit and Delete buttons to each expense in the History tab so editing populates the Add Expense form and updates balances on save."
- **Response Summary:** Added `editingExpenseId` state, `handleEditExpense(exp)` to populate form fields (both equal and custom splits), and `handleDeleteExpense(id)`.
- **Accepted / Changed / Rejected:** Accepted and added a **Cancel** button when editing so the user can exit edit mode cleanly.
- **Verification:** Tested TC-05 by deleting Sara's PKR 3,000 fuel expense and confirming Ali's net balance changed from `+5,000` to `+6,000`.

### Interaction 12 — [AI Mistake #3] Settle Up Dropdown Defaulting to Same Person
- **Tool:** Gemini
- **Prompt:** "Add a manual Record a Payment form under Balances & Settle Up with Payer, Paid To, and Amount fields."
- **Response Summary:** Initially both `settleFrom` and `settleTo` defaulted to `currentUser.id`, allowing a user to submit a payment from themselves to themselves if they didn't change the dropdown.
- **Accepted / Changed / Rejected:** **Changed** the `useEffect` initialization so `settleTo` defaults to a *different* group member (`activeGroup.memberIds.find(id => id !== currentUser.id)`), and added `settleFrom === settleTo` validation in `handleManualSettle`.
- **Verification:** Verified that Payer and Paid To default to two distinct members and submitting identical users shows an error toast.

### Interaction 13 — History Filters (Member, Category, Date)
- **Tool:** Gemini
- **Prompt:** "Add filters to the History tab so users can filter expenses and settlements by member, category, and exact date, plus a Clear button."
- **Response Summary:** Implemented `filterMember`, `filterCategory`, and `filterDate` state hooks filtering both `groupExpenses` and `groupSettlements`.
- **Accepted / Changed / Rejected:** Accepted; checked that filtering by a specific category hides settlements (since settlements do not have expense categories).
- **Verification:** Filtered Murree Trip by category `Travel` and confirmed only `Motorway Fuel` appeared.

### Interaction 14 — Mobile Responsiveness Check
- **Tool:** ChatGPT
- **Prompt:** "Check our Tailwind CSS grid and form classes in `App.jsx` for mobile screens (375px width) so there is no horizontal overflow."
- **Response Summary:** Recommended `grid-cols-1 md:grid-cols-4` for the main layout, `flex-col sm:flex-row` for expense cards and group headers, and `w-full` on form inputs.
- **Accepted / Changed / Rejected:** Accepted and applied responsive utility classes across all cards and tabs.
- **Verification:** Tested in Chrome DevTools responsive mode at `375x812` (iPhone) and `1280x800` (Desktop).

### Interaction 15 — Vite + Tailwind Production Build Configuration
- **Tool:** Gemini
- **Prompt:** "Generate the standard `package.json`, `vite.config.js`, `tailwind.config.js`, and `postcss.config.js` files needed to build and deploy this React app on Vercel."
- **Response Summary:** Generated clean configuration files for React 18, Vite 6, Tailwind CSS 3, and `lucide-react`.
- **Accepted / Changed / Rejected:** Accepted and verified `npm run build` compiles cleanly with zero errors.
- **Verification:** Ran `npm install` and `npm run build` locally to confirm the `dist/` bundle generated properly.

### Interaction 16 — Structuring Documentation & Test Cases
- **Tool:** Gemini
- **Prompt:** "Help organize the markdown templates for `01-approach.md`, `02-plan.md`, `03-ai-log.md`, and `04-reflection.md` based on our implemented code."
- **Response Summary:** Provided structured markdown headings matching all grading rubric items.
- **Accepted / Changed / Rejected:** Customized every section with my own design reasoning, hand-calculated test outputs, and actual bugs caught during testing.
- **Verification:** Checked that all 5 required files (`01-approach.md` through `04-reflection.md` plus `README.md`) match the exact filenames and sections specified in the PDF.