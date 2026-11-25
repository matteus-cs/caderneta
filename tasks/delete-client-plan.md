# Implementation Plan: Exclusão segura de cliente

## Overview

Adicionar exclusão de clientes na tela de detalhes. Um administrador confirma a ação; o servidor verifica o saldo devedor e rejeita a exclusão se houver qualquer valor pendente. Em caso de sucesso, a aplicação remove o cliente e seus registros relacionados, volta à listagem e atualiza os dados exibidos.

## Architecture Decisions

- Reutilizar a autenticação administrativa e a server action existente em `src/actions/ledger.ts`.
- Centralizar a regra de saldo e a exclusão no domínio (`src/lib/ledger.ts`), calculando saldo com `getClientWithStats` e repetindo a validação dentro de uma transação de escrita para reduzir risco de corrida com novas operações financeiras.
- Não alterar o esquema: as chaves estrangeiras existentes definem exclusão em cascata para compras e pagamentos; confirmar no teste de domínio que alocações também são removidas.
- Usar `window.confirm`, padrão já adotado na área administrativa, sem nova dependência.
- Erros esperados (cliente inexistente ou saldo devedor) devem retornar mensagem tratável pela interface; não expor falhas internas do banco.

## Task List

1. Definir e testar a operação de domínio que exclui somente cliente existente com saldo zero.
2. Expor a operação por server action autenticada, com revalidação e redirecionamento após sucesso.
3. Adicionar ação de exclusão na tela de detalhes, com confirmação e apresentação de erro de saldo.
4. Executar verificações focadas e gerais, revisar diff e atualizar esta lista.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Compras e pagamentos podem mudar entre leitura do saldo e exclusão. | Um cliente endividado poderia ser removido. | Fazer a verificação e o `DELETE` na mesma transação de escrita, considerando o suporte do driver transacional atual. |
| O saldo agregado pode divergir de soma bruta de pagamentos quando há alocações. | Bloqueio incorreto ou exclusão indevida. | Reutilizar a regra de saldo do domínio e cobrir pagamento parcial e saldo zero nos testes. |
| Erro da action pode desaparecer após confirmação. | Usuário não entende por que a exclusão não ocorreu. | Usar retorno de estado/mensagem acessível no formulário cliente e cobrir estado bloqueado. |

## Open Questions

- Nenhuma. A confirmação usa o padrão atual do navegador; nenhuma mudança de esquema ou dependência está prevista.
