# Skill: Desenvolvimento web (Next.js + Supabase)

> Guia de como este projeto (CamFinx) foi construído — pra replicar o método em um projeto novo com a mesma stack, não uma introdução genérica ao Next.js.

## Stack e por quê

| Camada | Escolha | Motivo |
|---|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Turbopack) | Elimina a necessidade de uma API separada — mutações são funções `"use server"` chamadas direto do componente |
| Linguagem | TypeScript | — |
| Estilo | Tailwind CSS v4 (`@theme` no CSS, sem `tailwind.config.js`) | Tokens de design (cores, fontes) centralizados em `globals.css` |
| Banco + Auth | Supabase (Postgres + Auth + Row Level Security) | RLS resolve isolamento multi-tenant sem precisar filtrar `user_id` manualmente em toda query |
| Gráficos | Recharts v3 | — |
| Ícones | lucide-react | — |

### Antes de escrever qualquer linha de código

Se a versão do framework for mais nova que o seu conhecimento de treinamento (era o caso do Next.js 16 aqui), **leia a documentação instalada em `node_modules/next/dist/docs/` antes de codar** — não assuma que as convenções do Next 14/15 continuam valendo. Neste projeto isso importou de verdade: `middleware.ts` virou `proxy.ts` (função exportada é `proxy`, não `middleware`), o runtime `edge` nesse arquivo não é mais suportado, e a API de `Tooltip` do Recharts mudou de assinatura na v3.

## Convenções estabelecidas neste projeto

### Nomenclatura em português no domínio, inglês no framework
Rotas, componentes, variáveis e funções de domínio ficam em português (`lancamentos`, `criarCategoria`, `podeUsarCategorias`) — é assim que o dono do projeto pensa sobre o problema. Only conceitos do próprio framework (`page.tsx`, `layout.tsx`, hooks do React) ficam em inglês, porque são do Next.js, não do domínio.

### Design tokens centralizados
Toda cor, fonte e classe utilitária repetida vive em `src/app/globals.css`, dentro de `@theme` (cores) e `@layer components` (`.card`, `.btn`, `.btn-claro`, `.btn-fantasma`, `.campo`, `.label`, `.rotulo`, `.num`). Nunca hardcode uma cor hex direto num componente — se repete em 2+ lugares, vira token.

### RLS é a linha de defesa real, não a UI
Toda tabela de usuário (`lancamentos`, `categorias`, `receitas`, `despesas_fixas`, `configuracoes`) tem uma policy `"dono"` idêntica:
```sql
create policy "dono" on public.<tabela> for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
Isso significa que o código do servidor **nunca precisa filtrar por `user_id` manualmente** — o Postgres já garante isso. Tabelas com padrão de leitura diferente (`perfis`: todo mundo lê tudo; `assinaturas`: só a própria linha, e só o gatilho/webhook escrevem) têm policies próprias, documentadas inline no `schema.sql`.

### Toda regra de negócio é checada duas vezes: UI e servidor
Um limite/trava (ex.: "só 2 categorias no plano grátis", "categoria padrão exige Pro") sempre tem duas camadas:
1. **UI**: desabilita a opção ou mostra aviso — é só conveniência, feedback imediato.
2. **Server action**: a validação real, porque quem chama a action não precisa ter passado pela UI (dev tools, replay de request, etc.).

Nunca confie só na camada 1. Ver `lib/planos.ts` (`podeLancarMais`, `podeCriarCategoria`, `podeUsarCategorias`) como referência do padrão.

### Feature flags via variável de ambiente, não config em banco
Quando uma regra só deve valer em produção real (não em dev local, nem em CI), a checagem fica assim (`lib/planos.ts`):
```ts
export const LIMITES_ATIVOS =
  process.env.VERCEL_ENV === "production" || process.env.FORCAR_LIMITES_PLANO === "true";
```
`VERCEL_ENV` só existe quando o deploy é real na Vercel — nunca em `next dev`/`next start` local, então dev fica sempre liberado por padrão. A segunda condição (`FORCAR_LIMITES_PLANO`) existe especificamente pra permitir testar a regra em CI/local sem precisar de produção — ver a skill de automação.

### Parser de dinheiro em português (BR)
Nunca use `.replace(",", ".")` ingênuo pra converter "1.500,00" em número — quebra com separador de milhar. Use uma função dedicada que trata milhar e decimal corretamente (`parseValor` em `lib/format.ts`), e sempre formate valores de saída com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` (`brl` em `lib/format.ts`).

### Edição inline, sem modal
Para editar um item de lista (categoria, lançamento, conta fixa, renda), o padrão é um componente cliente por linha (`LinhaCategoria`, `LinhaLancamento`, etc.) que alterna entre modo exibição e modo edição no lugar — sem navegar de página nem abrir modal:
```tsx
const [editando, setEditando] = useState(false);
// ...
if (editando) return <li>{/* formulário inline */}</li>;
return <li>{/* exibição normal + botão de lápis */}</li>;
```
"Salvar" chama a server action (`"use server"`), "Cancelar" só reseta o state local pro valor original.

### Mensagens de erro de provedores externos (Supabase Auth, Mercado Pago) nunca vão cruas pra tela
APIs como o GoTrue (Auth do Supabase) devolvem mensagens genéricas em inglês (`"Database error saving new user"`) que não significam nada pro usuário final. Sempre passe por uma função de tradução com fallback defensivo:
```ts
function mensagemErro(mensagem: string | undefined | null): string {
  if (!mensagem || typeof mensagem !== "string") {
    return "Não foi possível concluir agora por um erro inesperado. Tente novamente em instantes.";
  }
  if (MENSAGENS[mensagem]) return MENSAGENS[mensagem];
  // ... regras por padrão (regex) pra casos não mapeados individualmente
  return mensagem; // não mapeado: mostra o motivo original em vez de esconder tudo
}
```
E **sempre** envolva a chamada em `try/catch/finally` — sem isso, uma promise rejeitada (não um `{ error }` retornado, mas uma exceção de verdade) deixa o estado de carregamento travado pra sempre e pode renderizar lixo (`{}`) na tela. Foi um bug real neste projeto.

### Gotcha de whitespace em JSX
Texto que aparece logo depois de `{expressao}` e quebra linha antes da tag de fechamento perde o espaço em branco silenciosamente (o SWC/JSX corta espaço adjacente a quebra de linha). Se o texto renderizado ficar colado (`"julho de 2026cria"` em vez de `"julho de 2026 cria"`), a causa é essa — usar `{" "}` explícito resolve.

## Checklist pra uma feature nova completa

1. **Schema**: tabela(s) nova(s) em `supabase/schema.sql`, sempre com `create table if not exists`, RLS ativado, policy `"dono"` (ou a variante certa).
2. **Tipos**: adicionar em `lib/types.ts`.
3. **Server actions**: arquivo `acoes.ts` na rota, `"use server"` no topo — lembrar que esse tipo de arquivo só pode exportar funções async (uma constante solta quebra o build).
4. **UI**: página + componentes, seguindo os tokens/classes existentes.
5. **Limite/regra de negócio** (se houver): checar nos dois lados (UI + server action), documentar em `lib/planos.ts` se for relacionado a plano.
6. **Teste e2e**: cobrir o caminho feliz e pelo menos uma validação obrigatória (ver skill de automação).
7. **README**: atualizar a seção relevante — este projeto trata o README como fonte de verdade viva, não como algo que só se escreve no fim.
