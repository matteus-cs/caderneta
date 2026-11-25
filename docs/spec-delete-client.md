# Spec: Excluir cliente

## Objective

Permitir que um administrador exclua um cliente sem saldo devedor. A interface deve pedir confirmação antes da tentativa e a regra de saldo também deve ser aplicada no servidor. Clientes com saldo positivo não podem ser excluídos e devem receber uma mensagem clara.

## Tech Stack

Next.js 16 App Router, React 19, TypeScript e SQLite via `@libsql/client`, conforme as dependências atuais do projeto.

## Commands

- Desenvolvimento: `npm run dev`
- Build: `npm run build`
- Typecheck: `npm run tsc`
- Lint: `npm run lint`
- Testes: `npm run test`

## Project Structure

- `src/app/clientes/[id]/page.tsx`: tela de detalhes onde estará a ação de exclusão.
- `src/components/`: componente de confirmação/ação, se necessário.
- `src/actions/ledger.ts`: server action autenticada para exclusão.
- `src/lib/ledger.ts`: regra de saldo e operação de exclusão.
- `src/lib/*.test.ts`: testes de domínio da regra e dos casos permitidos/bloqueados.

## Code Style

Seguir TypeScript e os padrões atuais do projeto, manter operações de banco assíncronas e usar SQL parametrizado. Exemplo do padrão existente:

```ts
export async function updateClient(id: number, name: string) {
  return db.execute({
    sql: 'UPDATE clients SET name = ? WHERE id = ?',
    args: [name, id],
  });
}
```

## Testing Strategy

Usar Vitest. Cobrir exclusão quando o saldo é zero, bloqueio quando há saldo positivo e proteção de autorização/fluxo de confirmação conforme os testes existentes permitirem. Verificar também typecheck e lint após implementação.

## Boundaries

- Always: exigir sessão administrativa; aplicar a regra de saldo no servidor; apresentar confirmação explícita antes da exclusão; revalidar a listagem após excluir.
- Ask first: mudanças no esquema do banco, novas dependências ou alteração dos fluxos de histórico financeiro.
- Never: excluir cliente com saldo devedor; confiar apenas na confirmação ou validação do navegador para proteger a regra.

## Success Criteria

- Um administrador pode excluir um cliente com saldo devedor igual a zero após confirmar.
- A ação no servidor rejeita cliente com saldo positivo, mesmo se chamada diretamente sem passar pela interface.
- A tela mostra confirmação antes de enviar a exclusão.
- A tentativa bloqueada explica que é necessário quitar o saldo primeiro.
- Após exclusão bem-sucedida, o usuário retorna à listagem e o cliente não aparece mais.
- Testes cobrem sucesso e bloqueio por dívida.

## Open Questions

- Nenhum requisito bloqueador. A confirmação será feita por um diálogo do navegador (`window.confirm`) ou componente visual equivalente; a implementação deve seguir o padrão mais simples e acessível disponível no projeto.
