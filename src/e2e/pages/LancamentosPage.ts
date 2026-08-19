import type { Page } from "@playwright/test";

export class LancamentosPage {
  constructor(private readonly page: Page) {}

  async abrir(mes?: string) {
    const url = mes ? `/lancamentos?mes=${mes}` : "/lancamentos";
    await this.page.goto(url, { waitUntil: "networkidle" });
  }

  get dataInputs() {
    return this.page.locator('input[aria-label="Data"]');
  }
  get descricaoInputs() {
    return this.page.locator('input[aria-label="Descrição"]');
  }
  get valorInputs() {
    return this.page.locator('input[aria-label="Valor"]');
  }
  get categoriaSelects() {
    return this.page.locator('button[aria-label="Categoria"]');
  }

  /** Preenche uma linha do formulário de lançamento em lote (por padrão, a primeira). */
  async preencherLinha(opts: { descricao: string; valor: string; categoriaNome: string; data?: string; indice?: number }) {
    const i = opts.indice ?? 0;
    if (opts.data) await this.dataInputs.nth(i).fill(opts.data);
    await this.descricaoInputs.nth(i).fill(opts.descricao);
    await this.valorInputs.nth(i).fill(opts.valor);
    await this.categoriaSelects.nth(i).click();
    await this.page.getByRole("option", { name: opts.categoriaNome, exact: true }).click();
  }

  async adicionarLinha() {
    await this.page.click('button:has-text("Adicionar linha")');
  }

  /** Clica em Salvar e espera a confirmação — sem isso, uma navegação logo em seguida pode
   * cortar a server action pela metade (corrida real que já pegou um teste aqui). */
  async salvar() {
    await this.page.click('button:has-text("Salvar")');
    await this.mensagem.waitFor({ state: "visible" });
  }

  get linhasTabela() {
    return this.page.locator("table tbody tr");
  }

  get mensagem() {
    // Sucesso vira toast global (role="status", ver ToastProvider); erro fica
    // num span local (text-alerta) no próprio formulário.
    return this.page.locator('[role="status"], span.text-alerta').first();
  }
}
