# Task Checklist: Caderneta

## Phase 1: Environment Setup & Core Foundations
- [ ] Task 1: Initialize Project Configuration and Base Styling
- [ ] Task 2: Implement Money and Date Domain Utilities
- [ ] Task 3: Implement Database Schema and SQLite Database Connection
- [ ] Task 4: Implement Client Domain Model & Seed Script

### Checkpoint 1: Foundation Verification
- [ ] Unit tests pass cleanly for money, dates, db, and client logic (`npm test`)
- [ ] Seed script executes without error (`npm run seed`)
- [ ] Types verify cleanly (`npx tsc --noEmit`)

---

## Phase 2: Ledger Domain Logic (Purchases, Payments, FIFO Allocation)
- [ ] Task 5: Implement Purchase Domain Logic with Credit Limit Override
- [ ] Task 6: Implement Payment Domain Logic with FIFO Allocation
- [ ] Task 7: Implement Dashboard Queries, Sorting, and Search Logic

### Checkpoint 2: Core Domain Logic Complete
- [ ] All mandatory business rules tested in Vitest (FIFO allocation, partial payments, credit limits, over-limit overrides, overdue calculation, dashboard totals)
- [ ] `npm test` passes 100%

---

## Phase 3: Server Actions & UI Slices
- [ ] Task 8: Implement Core UI Components (SVG Icons, Masked Money Input, Copy Link)
- [ ] Task 9: Implement Server Actions and Form Validations
- [ ] Task 10: Implement Dashboard View (`/`)
- [ ] Task 11: Implement Client Detail Page (`/clientes/[id]`)
- [ ] Task 12: Implement Public Readonly Client View (`/c/[token]`)

### Checkpoint 3: End-to-End Application Flow
- [ ] Full application flow tested manually in browser
- [ ] `npm run build` passes without errors
- [ ] `npm test` passes

---

## Phase 4: Verification, Polish & Quality Checks
- [ ] Task 13: Final Quality Audit, Accessibility Check, and Suite Validation

### Checkpoint 4: Project Ready for Launch
- [ ] All tasks completed and verified
- [ ] `tasks/todo.md` checklist updated and marked complete
- [ ] Ready for user review
