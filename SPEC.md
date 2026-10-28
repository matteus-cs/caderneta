# Especificação: Caderneta

Status: aguardando aprovação  
Versão: 1 — 26/10/2026

## Objetivo

Substituir o caderno de fiado de um mercadinho de bairro por um app local, aberto direto no painel, sem login. O dono cadastra clientes, lança compras e pagamentos parciais, controla limite de fiado e vê quem está devendo há mais tempo. O cliente recebe um link somente leitura para conferir o próprio saldo e histórico.

Sucesso significa: o dono consegue operar o dia a dia sem papel, os valores fecham ao centavo, e o cliente entende o que deve sem precisar instalar nada.

### Fora de escopo nesta versão

- Login, multiusuário e multi-loja.
- Juros, multa ou parcelamento de compra.
- Edição ou exclusão de compras e pagamentos (só clientes são editáveis).
- Envio automático de mensagens; o WhatsApp é apenas um link `wa.me` com o endereço do cliente.
- Relatórios, exportação e backup automático.
- Notificações, e-mail e integrações externas.

## Assunções

1. O app roda no computador do balcão; o banco SQLite fica no próprio disco. Não há deploy público do painel.
2. Pagamento maior que o saldo devedor é bloqueado; não existe crédito a favor do cliente.
3. Limite de fiado `R$ 0,00` significa que o cliente não pode levar nada fiado.
4. O limite considera o saldo devedor atual. A compra é bloqueada quando `saldo + compra > limite`; acima do limite exige liberação explícita do dono, registrada na compra.
5. Vencimento é 30 dias corridos após a compra, sem juros. O "hoje" usado é o de `America/Sao_Paulo`.
6. O painel ordena clientes pela compra em aberto mais antiga ("deve há mais tempo"); clientes sem dívida vão para o fim.
7. O link público mostra apenas o cliente do token: nome, saldo, atraso e histórico. Não mostra telefone, limite, outros clientes nem navegação para o painel.
8. Textos, datas, números e moeda em português brasileiro.

## Stack

- Next.js 16.4 (App Router, Server Components e Server Actions), React 19, TypeScript 5.9.
- Tailwind CSS 4.3 com `@tailwindcss/postcss`; tokens visuais em `src/app/globals.css`.
- SQLite via `node:sqlite` (`DatabaseSync`), sem ORM, com SQL parametrizado.
- Vitest 5 para regras de negócio.
- Node 24 (o ambiente atual). `node:sqlite` ainda emite aviso de experimental; se o Next impedir o uso, a alternativa é `better-sqlite3` (exige aprovação por ser dependência nova).
- Sem biblioteca de ícones, sem emoji, sem imagem ou fonte externa. Ícones e ilustrações em SVG inline.

## Comandos

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm run start
npm run lint       # ESLint
npm test           # vitest run
npm run seed       # recria o banco e popula os 8 clientes de exemplo
npx tsc --noEmit   # checagem de tipos
```

Reset manual do banco: `rm -f data/caderneta.db && npm run seed`.

## Estrutura do projeto

```
src/app/layout.tsx              → shell, fontes do sistema e fundo de papel
src/app/page.tsx                → painel (totais + busca + lista de clientes)
src/app/clientes/[id]/page.tsx  → cliente, compras, pagamento e histórico
src/app/c/[token]/page.tsx      → visão pública somente leitura
src/app/actions.ts              → Server Actions (validam e chamam o domínio)
src/components/                 → formulários, cartões, ícones SVG, link copiável
src/lib/db.ts                   → conexão, pragmas e criação do schema
src/lib/schema.sql              → DDL do SQLite
src/lib/ledger.ts               → compras, pagamentos, FIFO, limite, atraso
src/lib/money.ts                → centavos, entrada mascarada e formatação BRL
src/lib/dates.ts                → datas de São Paulo, vencimento e dias de atraso
src/lib/schema.ts               → tipos compartilhados (opcional; só se reduzir duplicação)
scripts/seed.ts                 → dados de exemplo com datas relativas a hoje
data/caderneta.db               → banco local (ignorado pelo git)
tasks/plan.md e tasks/todo.md   → criados na fase de planejamento
```

## Modelo de dados

Todo valor monetário é `INTEGER` em centavos. Nenhum `REAL`/float em dinheiro.

```sql
clients (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,              -- só dígitos, 10 ou 11
  credit_limit_cents INTEGER NOT NULL CHECK (credit_limit_cents >= 0),
  public_token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
)

purchases (
  id INTEGER PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  purchased_on TEXT NOT NULL,       -- YYYY-MM-DD (data de São Paulo)
  due_on TEXT NOT NULL,             -- purchased_on + 30 dias
  limit_override INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
)

payments (
  id INTEGER PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  paid_on TEXT NOT NULL,            -- YYYY-MM-DD
  created_at TEXT NOT NULL
)

payment_allocations (
  id INTEGER PRIMARY KEY,
  payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  UNIQUE (payment_id, purchase_id)
)
```

Índices em `purchases(client_id, purchased_on)`, `purchases(client_id, due_on)`, `payments(client_id, paid_on)` e `payment_allocations(purchase_id)`.

Derivados (sempre calculados, nunca gravados como saldo):

- pago de uma compra = soma das alocações;
- restante de uma compra = `amount_cents - pago`;
- saldo do cliente = soma dos restantes > 0;
- atrasado = soma dos restantes de compras com `due_on < hoje`;
- dias de atraso = dias entre a compra vencida mais antiga em aberto e hoje;
- acima do limite = saldo > limite.

## Regras de negócio

### Clientes

- Nome obrigatório, 2 a 80 caracteres.
- Telefone obrigatório; aceitar máscara na entrada, guardar só dígitos e exibir formatado. Validar 10 ou 11 dígitos.
- Limite obrigatório, em centavos, maior ou igual a zero.
- Busca do painel por nome ou telefone, sem diferenciar maiúsculas nem acentos. O volume é pequeno; filtrar em memória sobre a lista já carregada.
- Token público: 24 bytes aleatórios em base64url, gerado no cadastro; nunca reutilizado.

### Compras

- Descrição e valor > 0 obrigatórios.
- `purchased_on` = hoje em São Paulo; `due_on` = hoje + 30 dias.
- Antes de inserir, calcular o saldo atual. Se `saldo + valor > limite`, bloquear, salvo se o formulário enviar `liberar_acima_do_limite = true`.
- Quando a compra excede o limite e é liberada, gravar `limit_override = 1`; o histórico mostra "Liberada acima do limite".
- Verificação e inserção acontecem na mesma transação `BEGIN IMMEDIATE`, com o saldo relido dentro dela.
- O formulário mostra o aviso e a caixa de liberação assim que o valor digitado ultrapassa o limite; o servidor valida de novo e é a fonte da verdade.

### Pagamentos

- Valor > 0 e menor ou igual ao saldo devedor; acima disso, bloquear com mensagem clara (sem crédito).
- O pagamento abate compras em aberto da mais antiga para a mais nova (`purchased_on`, depois `created_at`, depois `id`), criando uma alocação por compra até esgotar o valor.
- Pagamento e alocações são gravados na mesma transação; se qualquer etapa falhar, nada é gravado.
- O histórico de cada compra mostra valor, pago, restante e quais pagamentos a abateram.

### Atraso e painel

- Compra em aberto com `due_on < hoje` está atrasada; o cliente fica atrasado enquanto tiver qualquer compra nessa condição.
- Dias de atraso = hoje − `due_on` da compra vencida em aberto mais antiga.
- Painel: total na rua, total atrasado, quantidade de clientes atrasados e lista ordenada pela compra em aberto mais antiga. Cada linha mostra nome, telefone, saldo, limite e selo de atraso com dias.
- Cliente acima do limite recebe selo próprio, sem esconder o de atraso quando os dois se aplicam.

### Link público

- Rota `/c/[token]`, sem login, somente leitura, `noindex`.
- Busca exclusivamente pelo token; se não existir, 404.
- Mostra nome, saldo, atraso (se houver) e histórico de compras/pagamentos com restante por compra.
- Sem links para o painel e sem qualquer listagem de clientes.
- Bloco "Copiar link" e botão "Enviar no WhatsApp" (`https://wa.me/?text=...`), com URL absoluta derivada do host da requisição.

## Telas e componentes

### Painel `/`

- Cabeçalho com marca desenhada em SVG e botão "Novo cliente".
- Três cartões de resumo: na rua, atrasado, clientes atrasados.
- Busca por nome ou telefone via `GET` (`?q=`), com resultado vazio explicado.
- Lista/cartões de clientes clicáveis, ordenados por dívida mais antiga, com selos e valores.
- Estado vazio com ilustração de caderno aberto em SVG.

### Cliente `/clientes/[id]`

- Cabeçalho: nome, telefone, limite, saldo, selos, ações "Copiar link", "WhatsApp" e "Editar cliente".
- Formulário de compra: descrição, valor com máscara de centavos, aviso/liberação de limite.
- Formulário de pagamento: valor com máscara, mostra o saldo disponível para abater.
- Histórico cronológico (mais recente primeiro) misturando compras e pagamentos. Compra mostra vencimento, status, pago, restante, liberação e alocações. Pagamento mostra valor e compras abatidas.
- Edição do cliente em formulário na própria página; limite pode ficar abaixo do saldo atual (cliente passa a "acima do limite").

### Público `/c/[token]`

- Layout próprio, mobile-first, sem navegação do painel.
- Nome, saldo em destaque, aviso de atraso com dias e histórico enxuto.
- Rodapé "Caderneta do mercadinho" e aviso de que o valor é informativo.

## Estilo visual

Papel de caderno com caneta azul de balcão, mas com acabamento de app moderno.

- Fundo creme com linhas horizontais sutis e margem vermelha discreta, feitas em CSS.
- Tinta azul (`#1e3a8a`/`#1d4ed8`) para ações e valores; vermelho de margem para atraso; verde discreto para quitado.
- Cartões claros com borda fina, sombra suave e cantos levemente irregulares; sem excesso de rotação.
- Títulos com sublinhado desenhado em SVG; números com `font-variant-numeric: tabular-nums`.
- Fontes do sistema (sans para texto, serif para títulos), sem webfont.
- Ícones e ilustrações SVG inline, traço 1,75, pontas arredondadas, `currentColor`, desenhados à mão. Ícones decorativos com `aria-hidden`; botões com rótulo acessível.
- Contraste mínimo 4,5:1, foco visível, alvos de toque de 44px, layout de 320px a desktop.
- Status nunca só por cor: sempre acompanhado de texto ("Atrasado há 12 dias", "Acima do limite").

## Estilo de código

```ts
// Dinheiro sempre em centavos inteiros; formatação só na borda da UI.
const restanteCents = compra.amountCents - compra.pagoCents;
const saldo = formatBRL(restanteCents); // "R$ 12,34"
```

- Nomes de domínio em português (`compra`, `pagamento`, `saldo`, `atraso`) e termos técnicos em inglês.
- Server Actions pequenas: validar entrada, chamar `ledger.ts`, revalidar a rota e devolver erro de formulário.
- SQL sempre parametrizado; nenhuma concatenação de entrada do usuário.
- Valores digitados em campo de moeda com máscara de centavos: só dígitos, interpretados como centavos (`1234` → `R$ 12,34`). Nada de ponto/vírgula ambíguo.
- Componentes de servidor por padrão; `"use client"` só onde há interação (máscara, cópia, confirmação de liberação).

## Estratégia de testes

- Vitest, ambiente Node, testes em `src/lib/*.test.ts`, banco SQLite em memória criado a partir de `schema.sql`.
- Cobertura obrigatória das regras de dinheiro:
  1. pagamento parcial abate a compra mais antiga primeiro;
  2. um pagamento atravessa várias compras e deixa restantes corretos;
  3. pagamento maior que o saldo é rejeitado sem gravar nada;
  4. compra no limite exato é aceita; acima é bloqueada;
  5. acima do limite com liberação é aceita e marcada;
  6. vencimento em 30 dias, atraso e dias de atraso;
  7. saldo e total atrasado fecham com as alocações.
- Sem meta de cobertura numérica. Toda lógica nova de dinheiro ou data exige teste.
- Verificação de cada tarefa: `npm test`, `npx tsc --noEmit`, `npm run lint` e `npm run build` quando a tarefa tocar rotas.
- Verificação manual: painel, busca, cadastro/edição, compra bloqueada/liberada, pagamento parcial, link público aberto em aba anônima e tentativa de acessar outro token.

## Limites de trabalho

- **Sempre:** dinheiro em centavos inteiros; validar no servidor; SQL parametrizado; transação em pagamento e compra; UI em pt-BR; SVG inline; teste para regra de negócio; atualizar `tasks/todo.md` ao concluir tarefa.
- **Perguntar antes:** adicionar dependência fora da lista; alterar o schema depois do seed; criar exclusão de compra/pagamento/cliente; mudar a privacidade do link público; qualquer envio de dados para fora da máquina.
- **Nunca:** float para dinheiro; expor outros clientes na rota pública; versionar `data/caderneta.db`; commitar segredos; usar emoji, biblioteca de ícones, imagem ou fonte externa; guardar dados no `localStorage`.

## Critérios de sucesso

1. `npm run dev` abre o painel sem login e sem erro no console.
2. Os 8 clientes de exemplo aparecem com compras, pagamentos e alocações coerentes; há pelo menos um atrasado e um acima do limite.
3. Buscar por nome sem acento e por telefone com ou sem máscara encontra o cliente.
4. Cadastrar e editar cliente com nome, telefone e limite funciona, com erro visível para dados inválidos.
5. Anotar compra grava descrição, valor, data e vencimento em 30 dias; compra acima do limite é bloqueada e, com liberação, aceita e registrada no histórico.
6. Registrar pagamento parcial abate a compra mais antiga e mostra pago/restante por compra.
7. Pagamento acima do saldo é recusado com mensagem clara e não altera o banco.
8. Cliente com compra vencida aparece atrasado, com o número correto de dias; não há juros.
9. Painel mostra na rua, atrasado e a ordenação por dívida mais antiga corretamente.
10. Link público de um cliente mostra só os dados dele, sem navegação para o painel, e token inválido retorna 404.
11. Todos os valores exibidos e somados conferem ao centavo, inclusive após vários pagamentos.
12. `npm test`, `npx tsc --noEmit`, `npm run lint` e `npm run build` passam.
13. Não há emoji, ícone de biblioteca, imagem ou fonte externa no app.

## Questões abertas

1. **Pagamento acima do saldo:** bloquear (recomendado) ou aceitar e virar crédito? A spec assume bloquear.
2. **Limite zero:** bloquear qualquer fiado (recomendado) ou tratar zero como "sem limite"? A spec assume bloquear.
3. **Correção de lançamentos:** a versão não terá editar/excluir compra ou pagamento. Confirma que fica para depois?
4. **Git:** o diretório não é repositório. Posso rodar `git init` e commitar por tarefa?
5. **Uso local:** confirmar que o app é para rodar no computador do balcão, sem deploy em nuvem nem login.
6. **TypeScript 5.9:** fixar em 5.9 (recomendado para evitar atrito com o Next 16) em vez do 7.x recém-lançado?
