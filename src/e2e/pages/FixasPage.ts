import type { Page } from "@playwright/test";

export class FixasPage {
  constructor(private readonly page: Page) {}

  async abrir(mes?: string) {
    const url = mes ? `/fixas?mes=${mes}` : "/fixas";
    await this.page.goto(url, { waitUntil: "networkidle" });
  }

  /** Preenche e envia o formulário "Adicionar conta fixa" (sempre no topo da página). */
  async criarFixa(opts: {
    descricao: string; valor: string; dia?: string; categoria: string;
    parcelado?: { total: string; inicial?: string; mesInicio?: string };
    limitado?: { ocorrencias: string };
  }) {
    await this.page.fill("#descricao", opts.descricao);
    await this.page.fill("#valor", opts.valor);
    if (opts.dia) await this.page.fill("#dia", opts.dia);
    await this.page.locator("#categoria").click();
    await this.page.getByRole("option", { name: opts.categoria, exact: true }).click();

    if (opts.parcelado) {
      await this.page.getByLabel("Parcelado (ex.: Compra financiada em várias vezes)").check();
      await this.page.fill("#parcelas-total", opts.parcelado.total);
      if (opts.parcelado.inicial) await this.page.fill("#parcelas-inicial", opts.parcelado.inicial);
      if (opts.parcelado.mesInicio) await this.page.fill("#parcelas-mes-inicio", opts.parcelado.mesInicio);
    } else if (opts.limitado) {
      await this.page.getByLabel("Contrato com prazo (ex.: Aluguel de 12 meses)").check();
      await this.page.fill("#limite-ocorrencias", opts.limitado.ocorrencias);
    }

    await this.page.click('button:has-text("Adicionar conta fixa")');
    await this.toast.waitFor({ state: "visible" });
  }

  /** Clica em "Gerar contas do mês" e espera a confirmação (toast) — só clicar e seguir em
   * frente é uma corrida real: navegar pra outra página logo depois pode chegar antes da
   * mutação (server action + revalidatePath) terminar de fato. O texto é específico (não só
   * "algum toast visível") porque um toast anterior (ex.: "Conta fixa criada!", de um
   * criarFixa() chamado bem antes) pode ainda estar na tela e daria um falso positivo. */
  async gerarContasDoMes() {
    await this.page.click('button:has-text("Gerar contas do mês")');
    await this.page.getByText(/conta\(s\) do mês gerada|Nenhuma conta nova pra gerar/).waitFor({ state: "visible" });
  }

  get toast() {
    return this.page.locator('[role="status"]').first();
  }

  linhaFixa(descricao: string) {
    return this.page.locator("li", { hasText: descricao }).first();
  }

  async pausarOuReativar(descricao: string) {
    await this.linhaFixa(descricao).getByRole("button", { name: /^(Pausar|Reativar)$/ }).click();
  }

  async excluirFixa(descricao: string) {
    await this.linhaFixa(descricao).getByRole("button", { name: `Excluir ${descricao}` }).click();
  }
}
