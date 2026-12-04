# 02 - Implementation Plan & Test Cases

## Tasks & Estimates
- [x] Project setup & data model (1 hr) - Must Have
- [x] Auth & Group creation/invites (1.5 hrs) - Must Have
- [x] Equal & Custom split logic + Add Expense form (2 hrs) - Must Have
- [x] Net balances & Debt simplification algorithm (1.5 hrs) - Must Have
- [x] Settle up & History filters/edit/delete (1.5 hrs) - Must Have

## Hand-Calculated Test Cases
1. **Murree Trip Example:** Ali pays PKR 9,000, Sara pays PKR 3,000, Usman pays PKR 0 (Equal 3-way split = PKR 4,000 each) -> Usman pays Ali PKR 4,000; Sara pays Ali PKR 1,000.
2. **Uneven Paisa Split:** PKR 100 (10,000 paisa) split equally among 3 members -> 3,334 paisa, 3,333 paisa, 3,333 paisa (Sum = 10,000 paisa).
3. **Custom Split Validation:** Total PKR 5,000 with custom shares 2,000 + 2,500 = 4,500 -> Rejected with validation error.
4. **Partial Settlement:** After Usman pays Ali PKR 2,000, Usman's remaining debt drops from PKR 4,000 to PKR 2,000.
5. **Expense Deletion:** Deleting Sara's PKR 3,000 fuel expense recalculates everyone's share of the remaining PKR 9,000 hotel bill to PKR 3,000 each.
