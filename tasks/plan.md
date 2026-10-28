# Implementation Plan: Caderneta

## Overview

Caderneta é um aplicativo web local (rodando no computador do balcão de um mercadinho, sem login ou deploy em nuvem) projetado para substituir o caderno de papel de controle de fiado. O sistema permite ao dono cadastrar clientes, lançar compras com controle de limite de crédito (e liberação manual explicita), registrar pagamentos parciais com abatimento automático FIFO (das compras mais antigas para as mais recentes) e visualizar clientes ordenados por maior tempo de atraso. Além disso, cada cliente dispõe de um link público exclusivo e somente leitura (`/c/[token]`) para consultar seu próprio saldo, atraso e histórico sem acesso ao painel do comerciante.

## Architecture Decisions

- **Armazenamento e Conexão Local:** Uso do `node:sqlite` nativo (`DatabaseSync`), executando em arquivo local `data/caderneta.db` (ou em memória nos testes), com chaves estrangeiras ativadas (`PRAGMA foreign_keys = ON`) e transações do tipo `BEGIN IMMEDIATE` para operações concorrentes seguras.
- **Precisão Monetária:** Todos os valores financeiros são armazenados e manipulados rigorosamente como inteiros em centavos (`INTEGER`). Conversão/formatação BRL ocorre estritamente nas bordas da interface (`src/lib/money.ts`).
- **Gestão de Datas e Fuso Horário:** Garantia do fuso `America/Sao_Paulo` para identificação de "hoje" (`YYYY-MM-DD`), cálculo do vencimento (30 dias corridos) e contagem de dias em atraso (`src/lib/dates.ts`).
- **Alocação FIFO de Pagamentos:** Abatimento automático de pagamentos iniciando pela compra em aberto mais antiga (`purchased_on`, depois `created_at`, depois `id`), com gravação atômica da compra/pagamento e suas alocações em `payment_allocations`.
- **Arquitetura Next.js & UI:** Next.js 16.4 App Router com Server Components para leitura e Server Actions para escrita. Estilização via Tailwind CSS 4.3 (`@tailwindcss/postcss`) com variáveis CSS personalizadas criando efeito de papel de caderno (linhas horizontais, margem vermelha, tinta azul). Zero bibliotecas de ícones, emojis, imagens ou fontes externas (apenas SVGs inline e fontes do sistema).

---

## Task List

### Phase 1: Environment Setup & Core Foundations

#### Task 1: Initialize Project Configuration and Base Styling
**Description:** Configure package dependencies, Next.js, Tailwind CSS 4.3, TypeScript 5.9, Vitest 5, and the base layout CSS theme (notebook paper background, blue ink accent, system fonts).

**Acceptance criteria:**
- [ ] `package.json` contains scripts for `dev`, `build`, `start`, `lint`, `test`, `seed`, and `tsc`.
- [ ] Tailwind CSS 4.3 is configured via `@tailwindcss/postcss` and `src/app/globals.css`.
- [ ] `src/app/globals.css` defines root tokens and CSS rules for notebook paper background and blue ink accents.
- [ ] `src/app/layout.tsx` renders system fonts and default shell wrapper.

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Build succeeds: `npx tsc --noEmit`
- [ ] Manual check: `npm run dev` starts without runtime or CSS compilation errors.

**Dependencies:** None

**Files likely touched:**
- `package.json`
- `tsconfig.json`
- `postcss.config.mjs`
- `src/app/globals.css`
- `src/app/layout.tsx`

**Estimated scope:** Medium (3-5 files)

---

#### Task 2: Implement Money and Date Domain Utilities
**Description:** Create `src/lib/money.ts` (cent calculations, BRL formatting, cent input mask handling) and `src/lib/dates.ts` (America/Sao_Paulo current date, +30 days due date, overdue days calculation) with complete unit tests.

**Acceptance criteria:**
- [ ] `formatBRL(cents)` accurately formats integer cents into BRL string (e.g., `1234` → `"R$ 12,34"`).
- [ ] `parseMaskedCents(input)` converts raw digit input or masked input into exact integer cents.
- [ ] `getToday()`, `getDueDate(purchasedOn)`, and `getOverdueDays(dueOn, today)` strictly follow `America/Sao_Paulo` timezone rules.
- [ ] Comprehensive unit tests cover zero, positive, large values, edge dates, and month boundaries.

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/money.test.ts src/lib/dates.test.ts`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 1

**Files likely touched:**
- `src/lib/money.ts`
- `src/lib/dates.ts`
- `src/lib/money.test.ts`
- `src/lib/dates.test.ts`

**Estimated scope:** Medium (4 files)

---

#### Task 3: Implement Database Schema and SQLite Database Connection
**Description:** Create `src/lib/schema.sql` with table definitions and indexes (`clients`, `purchases`, `payments`, `payment_allocations`), and `src/lib/db.ts` managing `node:sqlite` `DatabaseSync` connection, foreign key pragmas, schema initialization, and test helper.

**Acceptance criteria:**
- [ ] `src/lib/schema.sql` defines tables with integer cents constraints, non-null fields, foreign keys with `ON DELETE CASCADE`, and required indexes.
- [ ] `src/lib/db.ts` connects to `data/caderneta.db`, enables `PRAGMA foreign_keys = ON`, and executes DDL.
- [ ] Helper `getTestDb()` provides an in-memory SQLite database instance pre-loaded with `schema.sql`.

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/db.test.ts`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 1, Task 2

**Files likely touched:**
- `src/lib/schema.sql`
- `src/lib/db.ts`
- `src/lib/db.test.ts`

**Estimated scope:** Small (3 files)

---

#### Task 4: Implement Client Domain Model & Seed Script
**Description:** Create client domain logic in `src/lib/ledger.ts` (creating, editing, fetching clients, generating 24-byte base64url public tokens) and build `scripts/seed.ts` populating 8 sample clients with relative dates, purchases, and payments.

**Acceptance criteria:**
- [ ] `createClient` validates name (2-80 chars) and phone (10-11 digits), generating unique public tokens.
- [ ] `updateClient` updates name, phone, and credit limit.
- [ ] `scripts/seed.ts` resets database and inserts 8 realistic sample clients with open debts, overdue debts, and over-limit status.
- [ ] Running `npm run seed` creates `data/caderneta.db` successfully.

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/ledger.test.ts`
- [ ] Seed succeeds: `npm run seed`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 2, Task 3

**Files likely touched:**
- `src/lib/ledger.ts`
- `scripts/seed.ts`
- `src/lib/ledger.test.ts`

**Estimated scope:** Medium (3 files)

---

### Checkpoint 1: Foundation Verification
- [ ] Unit tests pass cleanly for money, dates, db, and client logic (`npm test`).
- [ ] Seed script executes without error (`npm run seed`).
- [ ] Types verify cleanly (`npx tsc --noEmit`).

---

### Phase 2: Ledger Domain Logic (Purchases, Payments, FIFO Allocation)

#### Task 5: Implement Purchase Domain Logic with Credit Limit Override
**Description:** Add purchase creation (`addPurchase`) in `src/lib/ledger.ts` inside a `BEGIN IMMEDIATE` transaction. Include limit check (`saldo + compra > limite`), override flag handling (`limit_override`), automatic `due_on` calculation (today + 30 days), and unit tests.

**Acceptance criteria:**
- [ ] Re-reads current client balance inside transaction before inserting purchase.
- [ ] Blocks purchase if `saldo + compra > credit_limit_cents` when `limit_override` is false.
- [ ] Allows and records purchase with `limit_override = 1` when explicit override is provided.
- [ ] Correctly sets `purchased_on` (today in SP) and `due_on` (today + 30 days).

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/ledger.test.ts`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 4

**Files likely touched:**
- `src/lib/ledger.ts`
- `src/lib/ledger.test.ts`

**Estimated scope:** Small (2 files)

---

#### Task 6: Implement Payment Domain Logic with FIFO Allocation
**Description:** Add payment registration (`addPayment`) in `src/lib/ledger.ts` within a `BEGIN IMMEDIATE` transaction. Validate payment amount against total open balance and allocate payment across open purchases starting from the oldest purchase (`purchased_on`, `created_at`, `id`).

**Acceptance criteria:**
- [ ] Rejects payment if amount exceeds current total open balance (no client credit).
- [ ] Abates open purchases starting from the oldest purchase to the newest.
- [ ] Creates corresponding `payment_allocations` records linking `payment_id` and `purchase_id`.
- [ ] Rollbacks completely if any step fails during the transaction.

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/ledger.test.ts`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 5

**Files likely touched:**
- `src/lib/ledger.ts`
- `src/lib/ledger.test.ts`

**Estimated scope:** Small (2 files)

---

#### Task 7: Implement Dashboard Queries, Sorting, and Search Logic
**Description:** Implement ledger queries in `src/lib/ledger.ts` for dashboard summary stats (total debt, total overdue, total overdue clients), client list sorting (by oldest open overdue/debt purchase first, clients without debt last), and name/phone search filtering.

**Acceptance criteria:**
- [ ] Calculates exact total debt, overdue debt, and count of overdue clients across all clients.
- [ ] Sorts clients by the age of their oldest unpaid purchase (most overdue first).
- [ ] Calculates individual client balance, overdue balance, days overdue, and above-limit status.
- [ ] Filters clients in memory by name or phone ignoring case and accents.

**Verification:**
- [ ] Tests pass: `npx vitest run src/lib/ledger.test.ts`
- [ ] Build succeeds: `npx tsc --noEmit`

**Dependencies:** Task 6

**Files likely touched:**
- `src/lib/ledger.ts`
- `src/lib/ledger.test.ts`

**Estimated scope:** Small (2 files)

---

### Checkpoint 2: Core Domain Logic Complete
- [ ] All mandatory business rules tested in Vitest (FIFO allocation, partial payments, credit limits, over-limit overrides, overdue calculation, dashboard totals).
- [ ] `npm test` passes 100%.

---

### Phase 3: Server Actions & UI Slices

#### Task 8: Implement Core UI Components (SVG Icons, Masked Money Input, Copy Link)
**Description:** Create reusable client-side and server-side UI components: inline hand-drawn style SVG icons, cent-masked currency input field (`CentsInput`), copy-to-clipboard button, and badge indicators (Atrasado, Acima do limite, Quitado).

**Acceptance criteria:**
- [ ] All icons are inline SVGs with `stroke-width="1.75"`, `stroke-linecap="round"`, `currentColor`, and `aria-hidden="true"`.
- [ ] `CentsInput` handles raw digit entries and formats live as BRL currency (e.g. typing `1234` yields `R$ 12,34`).
- [ ] Copy link component provides visual feedback upon copying public token link.
- [ ] Badges show text and color without relying solely on color for status.

**Verification:**
- [ ] Build succeeds: `npx tsc --noEmit`
- [ ] Manual check: Components render properly without console warnings.

**Dependencies:** Task 1, Task 2

**Files likely touched:**
- `src/components/icons.tsx`
- `src/components/cents-input.tsx`
- `src/components/copy-button.tsx`
- `src/components/badges.tsx`

**Estimated scope:** Medium (4 files)

---

#### Task 9: Implement Server Actions and Form Validations
**Description:** Create `src/app/actions.ts` exposing Server Actions for client creation, client edition, purchase creation (with override option), and payment registration. Integrate validation and route revalidation (`revalidatePath`).

**Acceptance criteria:**
- [ ] `createClientAction` validates name and phone, creates client, and redirects/revalidates.
- [ ] `updateClientAction` validates inputs and updates client details.
- [ ] `addPurchaseAction` checks credit limit and returns structured error/flag if limit is exceeded without override.
- [ ] `addPaymentAction` validates payment against total balance and records payment.

**Verification:**
- [ ] Build succeeds: `npx tsc --noEmit`
- [ ] Tests pass: `npm test`

**Dependencies:** Task 7, Task 8

**Files likely touched:**
- `src/app/actions.ts`

**Estimated scope:** Small (1-2 files)

---

#### Task 10: Implement Dashboard View (`/`)
**Description:** Build `src/app/page.tsx` rendering header with logo and "Novo cliente" action, 3 summary cards ("na rua", "atrasado", "clientes atrasados"), search bar (`?q=`), client card list ordered by oldest debt, and empty state with notebook illustration SVG.

**Acceptance criteria:**
- [ ] Renders summary cards with exact totals calculated from database.
- [ ] Search input filters client list by name or phone without accent sensitivity.
- [ ] Client cards display name, phone, balance, credit limit, overdue badge with days, and above-limit badge.
- [ ] "Novo cliente" modal/drawer allows adding new clients directly from dashboard.

**Verification:**
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Dashboard loads at `http://localhost:3000/`, search works, modals open/close.

**Dependencies:** Task 9

**Files likely touched:**
- `src/app/page.tsx`
- `src/components/client-form-modal.tsx`
- `src/components/client-card.tsx`

**Estimated scope:** Medium (3-4 files)

---

#### Task 11: Implement Client Detail Page (`/clientes/[id]`)
**Description:** Build `src/app/clientes/[id]/page.tsx` displaying client header (info, badges, "Copiar link", "WhatsApp", "Editar cliente"), purchase registration form with limit warning & override toggle, payment form with available balance display, combined timeline history, and edit client form.

**Acceptance criteria:**
- [ ] Header displays client details, badges, copy link button, and `wa.me` WhatsApp link.
- [ ] Purchase form displays warning and checkbox when entered amount exceeds credit limit.
- [ ] Payment form restricts input to maximum available balance and shows available balance helper text.
- [ ] History timeline merges purchases and payments reverse-chronologically, showing remaining purchase balance, allocation breakdowns, and limit override labels.
- [ ] Client edit form updates name, phone, and credit limit seamlessly.

**Verification:**
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Test adding purchase above limit with/without override, making partial payment, checking allocation breakdown.

**Dependencies:** Task 10

**Files likely touched:**
- `src/app/clientes/[id]/page.tsx`
- `src/components/purchase-form.tsx`
- `src/components/payment-form.tsx`
- `src/components/client-history.tsx`
- `src/components/edit-client-modal.tsx`

**Estimated scope:** Medium (5 files)

---

#### Task 12: Implement Public Readonly Client View (`/c/[token]`)
**Description:** Build `src/app/c/[token]/page.tsx` with standalone mobile-first layout (`noindex`), fetching client solely by public token (returning 404 if invalid), displaying client name, bold current balance, overdue alert banner, concise purchase/payment history with remaining balances, copy link, and WhatsApp share button.

**Acceptance criteria:**
- [ ] Returns 404 status page if token does not match any client.
- [ ] Layout contains no panel navigation header, sidebars, or links to other clients.
- [ ] Displays client name, current balance in prominent typography, overdue status with days, and purchase/payment list with remaining balances per purchase.
- [ ] "Copiar link" and "Enviar no WhatsApp" buttons generate valid URLs derived from request host headers.
- [ ] Footer includes "Caderneta do mercadinho" disclaimer.

**Verification:**
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Open valid public URL in incognito tab; attempt accessing invalid token.

**Dependencies:** Task 11

**Files likely touched:**
- `src/app/c/[token]/page.tsx`
- `src/app/c/[token]/layout.tsx`

**Estimated scope:** Small (2 files)

---

### Checkpoint 3: End-to-End Application Flow
- [ ] Full application flow tested manually in browser.
- [ ] `npm run build` passes without errors.
- [ ] `npm test` passes.

---

### Phase 4: Verification, Polish & Quality Checks

#### Task 13: Final Quality Audit, Accessibility Check, and Suite Validation
**Description:** Conduct complete quality verification across contrast ratios (>= 4.5:1), 44px touch targets, tabular-nums on currency, SVG inline cleanliness (no external fonts/images/emojis/libs), and execute full verification suite (`npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`).

**Acceptance criteria:**
- [ ] All text meets WCAG AA contrast (4.5:1).
- [ ] Touch targets are at least 44x44px.
- [ ] All monetary displays use `font-variant-numeric: tabular-nums`.
- [ ] No external fonts, icons, emojis, or external images exist in codebase.
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` execute without any warnings or errors.

**Verification:**
- [ ] All suite commands pass cleanly:
  ```bash
  npm test && npx tsc --noEmit && npm run lint && npm run build
  ```

**Dependencies:** Task 12

**Files likely touched:**
- `src/app/globals.css`
- Any UI components needing minor styling tweaks.

**Estimated scope:** Small (1-3 files)

---

### Checkpoint 4: Project Ready for Launch
- [ ] All tasks completed and verified.
- [ ] `tasks/todo.md` checklist updated and marked complete.
- [ ] Ready for user review.

---

## Risks and Mitigations

| Risk | Impact | Strategy |
|------|--------|----------|
| `node:sqlite` experimental warning in Node 24 | Low | Standard Node 24 built-in; if Next.js bundler blocks runtime loading, fallback to `better-sqlite3` (requires user approval). |
| Race condition during concurrent purchase/payment insertion | High | Enforce SQLite `BEGIN IMMEDIATE` transactions and re-verify client total open balance inside transaction. |
| Inconsistent floating point money rounding | High | Enforce pure integer cents across all DB columns, calculations, and inputs. No floats used for currency. |
| Date boundary discrepancies across client and server | Medium | Enforce `America/Sao_Paulo` timezone explicitly in `dates.ts` for all date calculations (`purchased_on`, `due_on`, `paid_on`). |

---

## Open Questions

1. **Payment exceeding balance:** Blocked with clear message (as specified in SPEC.md).
2. **Zero credit limit (`R$ 0,00`):** Blocks any on-credit purchase unless explicitly overridden by the store owner.
3. **Editing/Deleting purchases or payments:** Out of scope for Version 1 (only client details are editable).
4. **Git Repository:** Repository currently uninitialized. Will prompt user or initialize local repo when needed.
5. **Local Execution:** Desktop/counter single-node local execution on `localhost:3000` without cloud deployment or auth.
6. **TypeScript version:** Fixed at TypeScript 5.9.
