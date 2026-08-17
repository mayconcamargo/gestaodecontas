import { test, expect } from "../../fixtures/fixtures";

const TAMANHOS = [
  { nome: "celular", width: 375, height: 812 },
  { nome: "tablet", width: 768, height: 1024 },
  { nome: "laptop", width: 1280, height: 800 },
  { nome: "monitor-32-1440p", width: 2560, height: 1440 },
  { nome: "monitor-32-4k", width: 3840, height: 2160 },
];

// Cabecalho.tsx é compartilhado por todas essas páginas — testar só o
// Dashboard deixou passar um bug real (SeletorMes + botão de ação não
// quebravam linha no mobile em /lancamentos e /fixas, estourando a
// viewport). Cobrindo todas as páginas que usam <Cabecalho mes={...} acao={...}>.
const PAGINAS = [
  { caminho: "/dashboard", titulo: "Dashboard" },
  { caminho: "/lancamentos", titulo: "Lançamentos" },
  { caminho: "/categorias", titulo: "Categorias" },
  { caminho: "/fixas", titulo: "Contas fixas" },
  { caminho: "/renda", titulo: "Renda" },
  { caminho: "/emprestimos", titulo: "Simulador de Empréstimo" },
  { caminho: "/notas-fiscais", titulo: "Notas Fiscais" },
];

test.describe("Responsividade — nenhuma página gera scroll horizontal", () => {
  for (const { caminho, titulo } of PAGINAS) {
    for (const { nome, width, height } of TAMANHOS) {
      test(`${caminho} renderiza sem estourar a viewport em ${nome} (${width}x${height})`, async ({ contaNova, page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(caminho);
        // exact: true porque /renda também tem um h2 "Suas metas com essa renda",
        // que a busca por substring de "Renda" também casava (strict mode violation).
        await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible();

        // não pode haver scroll horizontal (largura do documento não passa da viewport)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);
      });
    }
  }

  test("em telas largas o conteúdo principal fica centralizado, não colado à esquerda", async ({ contaNova, page }) => {
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto("/dashboard");

    const aside = page.locator("aside");
    const main = page.locator("main");
    const asideBox = await aside.boundingBox();
    const box = await main.boundingBox();
    expect(asideBox).not.toBeNull();
    expect(box).not.toBeNull();

    const colunaEsquerda = asideBox!.x + asideBox!.width;
    const espacoEsquerda = box!.x - colunaEsquerda;
    const espacoDireita = 2560 - (box!.x + box!.width);
    // margens não precisam ser idênticas, mas não pode sobrar quase tudo de um único lado
    expect(Math.abs(espacoEsquerda - espacoDireita)).toBeLessThan(100);
  });
});
