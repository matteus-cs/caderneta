# Tarefas: Exclusão segura de cliente

## Task 1: Regra de domínio e exclusão transacional

**Descrição:** Implementar no ledger uma operação que confirme a existência do cliente, calcule o saldo devedor atual e exclua somente quando o saldo for zero. Verificação e exclusão devem ocorrer na mesma transação.

**Critérios de aceitação:**
- [x] Cliente com saldo zero é excluído.
- [x] Cliente com saldo positivo não é excluído e recebe erro de domínio claro.
- [x] Cliente inexistente recebe erro claro; dados relacionados permanecem consistentes.
- [x] Testes cobrem cliente sem compras, dívida quitada e dívida parcialmente aberta; a exclusão em cascata não deixa registros órfãos.

**Verificação:** `npx vitest run src/lib/ledger.test.ts`

**Dependências:** Nenhuma.

**Arquivos prováveis:** `src/lib/ledger.ts`, `src/lib/ledger.test.ts`.

**Escopo estimado:** Pequeno.

## Task 2: Server action autenticada

**Descrição:** Criar action de exclusão que exige administrador, chama a operação de domínio, revalida a listagem e redireciona para `/` após sucesso. Erros esperados devem ser devolvidos em formato que a interface possa exibir.

**Critérios de aceitação:**
- [x] Usuário sem sessão administrativa não consegue excluir.
- [x] Tentativa bloqueada por saldo devolve mensagem compreensível e não redireciona como sucesso.
- [x] Sucesso revalida `/` e retorna à listagem.

**Verificação:** `npm run tsc` e teste focado da action, se o padrão de testes existente permitir isolá-la.

**Dependências:** Task 1.

**Arquivos prováveis:** `src/actions/ledger.ts` e teste de action, se necessário.

**Escopo estimado:** Pequeno.

## Checkpoint: Domínio e action

- [ ] Testes de ledger e typecheck passam.
- [ ] A chamada direta à action não permite contornar autenticação ou regra de saldo.

## Task 3: Confirmação e feedback na tela

**Descrição:** Adicionar botão de exclusão à tela de cliente, usando confirmação explícita antes do envio e exibindo mensagem retornada quando houver dívida.

**Critérios de aceitação:**
- [x] Cancelar a confirmação não envia exclusão.
- [x] Confirmar envia a action autenticada.
- [x] Saldo devedor bloqueia a ação e mostra orientação para quitar a dívida.
- [x] Sucesso retorna à listagem, onde o cliente não aparece mais.
- [x] Controles têm nome acessível e feedback de erro anunciado de forma acessível.

**Verificação:** `npm run tsc`, `npm run lint` e conferência manual da tela para cancelamento, bloqueio por saldo e sucesso.

**Dependências:** Task 2.

**Arquivos prováveis:** `src/app/clientes/[id]/page.tsx`, componente novo em `src/components/` se necessário.

**Escopo estimado:** Pequeno.

## Task 4: Verificação final

**Descrição:** Executar a suíte completa, typecheck e lint, corrigir regressões da funcionalidade e revisar o diff.

**Critérios de aceitação:**
- [ ] Todos os critérios da spec `docs/spec-delete-client.md` estão cobertos.
- [ ] `npm run test`, `npm run tsc` e `npm run lint` passam.
- [ ] Nenhuma alteração não relacionada ou mudança de esquema foi introduzida.

**Verificação:** `npm run test`, `npm run tsc`, `npm run lint`.

**Dependências:** Tasks 1–3.

**Arquivos prováveis:** arquivos da funcionalidade e testes associados.

**Escopo estimado:** Pequeno.

## Checkpoint: Pronto para revisão

- [ ] Fluxo confirmado manualmente em saldo zero e saldo positivo.
- [ ] Testes, typecheck e lint passam.
- [ ] Diff final revisado contra a spec.
