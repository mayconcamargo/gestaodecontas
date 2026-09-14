import type { Page } from "@playwright/test";

export class RendaPage {
  constructor(private readonly page: Page) {}

  async abrir(mes?: string) {
    const url = mes ? `/renda?mes=${mes}` : "/renda";
    await this.page.goto(url, { waitUntil: "networkidle" });
  }

  async adicionar(descricao: string, valor: string) {
    await this.page.fill("#descricao", descricao);
    await this.page.fill("#valor", valor);
    await this.page.click('button:has-text("Adicionar renda")');
    await this.page.getByText("Renda criada!").waitFor({ state: "visible" });
  }

  /** Preenche o valor/descrição a partir do saldo de uma conta do Patrimônio (só aparece com subcontas cadastradas). */
  async usarSaldoDaConta(nomeConta: string) {
    await this.page.locator("#subconta-renda").click();
    await this.page.getByRole("option", { name: nomeConta, exact: true }).click();
  }

  get alternadorPatrimonioComoRenda() {
    return this.page.getByRole("switch", { name: "Usar saldo do Patrimônio como renda" });
  }

  linhaReceita(descricao: string) {
    return this.page.locator("li", { hasText: descricao }).first();
  }

  async editarReceita(descricaoAtual: string, dados: { descricao?: string; valor?: string; recorrente?: boolean }) {
    await this.linhaReceita(descricaoAtual).getByRole("button", { name: `Editar ${descricaoAtual}` }).click();

    // O aria-label desses campos vem da descrição ORIGINAL (prop, não o state local em edição),
    // então continua estável mesmo depois de digitar um valor novo — diferente do `hasText` de
    // linhaReceita(), que para de bater assim que o texto vira valor de <input> (não é mais texto
    // visível do <li>). Por isso escopamos a partir daqui, não reaproveitando aquele locator.
    const campoDescricao = this.page.getByLabel(`Descrição de ${descricaoAtual}`);
    const linha = this.page.locator("li").filter({ has: campoDescricao });

    if (dados.descricao) await campoDescricao.fill(dados.descricao);
    if (dados.valor) await this.page.getByLabel(`Valor de ${descricaoAtual}`).fill(dados.valor);
    if (dados.recorrente !== undefined) {
      const checkbox = linha.getByRole("checkbox");
      const marcado = await checkbox.isChecked();
      if (marcado !== dados.recorrente) await checkbox.click();
    }
    await linha.getByRole("button", { name: "Salvar" }).click();
    await this.page.getByText("Renda atualizada!").waitFor({ state: "visible" });
  }

  async excluirReceita(descricao: string) {
    await this.linhaReceita(descricao).getByRole("button", { name: `Excluir ${descricao}` }).click();
    await this.page.getByText("Renda excluída.").waitFor({ state: "visible" });
  }
}
