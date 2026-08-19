import type { Page } from "@playwright/test";
import { ROTULO_TIPO_SUBCONTA, type TipoSubconta } from "@/lib/types";

export class PatrimonioPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/patrimonio", { waitUntil: "networkidle" });
  }

  async criarConta(nome: string) {
    await this.page.fill("#nome-conta", nome);
    await this.page.click('button:has-text("Adicionar conta")');
    await this.page.getByText("Conta criada!").waitFor({ state: "visible" });
  }

  /** Abre "Nova subconta" no card da conta indicada e preenche o formulário. */
  async criarSubconta(nomeConta: string, opts: { nome: string; tipo?: string; saldo: string }) {
    const cartao = this.page.locator("section", { has: this.page.getByRole("heading", { name: nomeConta }) });
    await cartao.getByRole("button", { name: "Nova subconta" }).click();

    const form = cartao.locator("form");
    await form.locator("input.campo").first().fill(opts.nome);
    if (opts.tipo) {
      await form.getByRole("combobox").click();
      await this.page.getByRole("option", { name: ROTULO_TIPO_SUBCONTA[opts.tipo as TipoSubconta], exact: true }).click();
    }
    await form.locator('input[inputmode="decimal"]').fill(opts.saldo);
    await form.getByRole("button", { name: "Criar subconta" }).click();
    await this.page.getByText("Subconta criada!").waitFor({ state: "visible" });
  }

  linhaSubconta(nome: string) {
    return this.page.locator("li", { hasText: nome }).first();
  }

  async marcarContaRenda(nomeSubconta: string) {
    await this.linhaSubconta(nomeSubconta).getByRole("button", { name: new RegExp(`Marcar ${nomeSubconta} como conta de renda`) }).click();
    await this.page.getByText("Marcada como sua conta de renda!").waitFor({ state: "visible" });
  }

  get saldoTotal() {
    return this.page.locator("header").getByText(/^R\$/);
  }
}
