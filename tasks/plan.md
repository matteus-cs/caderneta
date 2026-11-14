# Plano de Implementação: Caderneta v2 — Admins, Endereço, Telefone Opcional e Descrição Opcional

Status: Planejado  
Data: 13/04/2026

## Visão Geral das Tarefas

1. **Atualização do Banco de Dados e Schema (`src/lib/schema.sql`, `src/lib/db.ts`)**
   - Adicionar tabela `admins`.
   - Atualizar tabela `clients` para tornar `phone` opcional e adicionar `address`.
   - Atualizar tabela `purchases` para tornar `description` opcional (ou com default `'Compra'`).
   - Atualizar funções de seed e migração se necessário.

2. **Módulo de Autenticação e Administradores (`src/lib/auth.ts`, Actions, Telas de Login/Admin)**
   - Implementar hash de senha seguro com `crypto` nativo do Node.js (`scrypt` ou `pbkdf2`).
   - Funções de login, verificação de sessão, criação de admin e redefinição de senha em `src/lib/auth.ts`.
   - Seed do admin padrão em `scripts/seed.ts`.
   - Rotas de login (`/admin/login`), gerenciamento de administradores (`/admin/settings` ou painel admin).

3. **Ajustes de Cliente (Telefone Opcional e Endereço)**
   - Atualizar `src/lib/ledger.ts` e Server Actions para aceitar `phone` opcional e `address` opcional.
   - Atualizar componentes de formulário (`new-client-form.tsx`, `edit-client-modal.tsx`) e página de detalhes do cliente (`/clientes/[id]/page.tsx`).

4. **Ajustes de Venda (Descrição Opcional)**
   - Atualizar `src/lib/ledger.ts` e `purchase-form.tsx` para tratar descrição opcional (default `'Compra'`).

5. **Testes e Validação**
   - Escrever testes unitários para autenticação de admin, cliente com telefone opcional/endereço, e venda com descrição opcional.
   - Executar `npm test`, `npx tsc --noEmit`, `npm run lint` e `npm run build`.
