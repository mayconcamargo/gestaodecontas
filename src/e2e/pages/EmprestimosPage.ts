import type { Page } from "@playwright/test";
import { ROTULO_TIPO_EMPRESTIMO, type TipoEmprestimo } from "@/lib/types";

export class EmprestimosPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/emprestimos", { waitUntil: "networkidle" });
  }

  async abrirAba(nome: "Simulador" | "Empréstimos" | "Pagamentos" | "Parcelas") {
    await this.page.getByRole("button", { name: nome, exact: true }).click();
  }

  /** Preenche a aba Simulador com taxa de juros informada e clica em Calcular. */
  async simularPorTaxa(opts: { tipo: TipoEmprestimo; nome: string; valor: string; prazoMeses: string; taxaMensalPct: string }) {
    await this.page.getByRole("radio", { name: ROTULO_TIPO_EMPRESTIMO[opts.tipo].rotulo }).click();
    await this.page.fill("#emp-nome", opts.nome);
    await this.page.fill("#emp-valor", opts.valor);
    await this.page.fill("#emp-prazo", opts.prazoMeses);
    await this.page.fill("#emp-taxa", opts.taxaMensalPct);
    await this.page.click('button:has-text("Calcular Empréstimo")');
  }

  /** Clica em "Salvar empréstimo" e espera a confirmação — só clicar e seguir em frente é
   * uma corrida real: trocar de aba logo depois pode chegar antes da mutação terminar. */
  async salvarSimulacao() {
    await this.page.click('button:has-text("Salvar empréstimo")');
    await this.page.getByText("Empréstimo criado! Confira na aba Empréstimos.").waitFor({ state: "visible" });
  }

  linhaEmprestimo(nome: string) {
    return this.page.locator("li", { hasText: nome }).first();
  }

  async selecionarNoGerenciarPagamentos(nome: string) {
    await this.page.locator('button[aria-label="Selecionar empréstimo"]').click();
    await this.page.getByRole("option", { name: nome, exact: true }).click();
  }
}
