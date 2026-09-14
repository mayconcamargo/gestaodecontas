import type { Page } from "@playwright/test";

export class ConfiguracoesPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/configuracoes", { waitUntil: "networkidle" });
  }

  async irPara(aba: "Meu perfil" | "Modelos" | "Menu") {
    await this.page.getByRole("button", { name: aba }).click();
  }

  // ---------- Meu perfil ----------

  async alterarSenha(senhaAtual: string, novaSenha: string) {
    await this.page.fill("#senha-atual", senhaAtual);
    await this.page.fill("#nova-senha-perfil", novaSenha);
    await this.page.fill("#confirmar-nova-senha-perfil", novaSenha);
    await this.page.click('button:has-text("Alterar senha")');
  }

  get erroSenha() {
    return this.page.getByText("Senha atual incorreta.");
  }

  get sucessoSenha() {
    return this.page.getByText("Senha alterada!");
  }

  // ---------- Modelos ----------

  cardModelo(nome: "Método 50/30/20" | "Orçamento Base Zero") {
    return this.page.getByRole("button", { name: new RegExp(nome), exact: false });
  }

  async escolherModelo(nome: "Método 50/30/20" | "Orçamento Base Zero") {
    await this.cardModelo(nome).click();
  }

  async definirMetaCategoria(nomeCategoria: string, valor: string) {
    await this.page.locator(`input[aria-label="Valor planejado para ${nomeCategoria}"]`).fill(valor);
  }

  async salvarAlocacao() {
    await this.page.click('button[aria-label="Salvar alocação do orçamento base zero"]');
    await this.page.getByText("Alocação atualizada!").waitFor({ state: "visible" });
  }

  // ---------- Menu ----------

  toggleMenu(nome: string) {
    return this.page.getByRole("switch", { name: `Mostrar ${nome} no menu` });
  }

  async alternarItemMenu(nome: string) {
    await this.toggleMenu(nome).click();
  }

  async salvarMenu() {
    await this.page.getByRole("button", { name: "Salvar", exact: true }).click();
  }

  get sucessoMenu() {
    return this.page.getByText("Menu atualizado!");
  }
}
