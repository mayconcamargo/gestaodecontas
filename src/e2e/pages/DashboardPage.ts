import type { Page } from "@playwright/test";

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async abrir() {
    await this.page.goto("/dashboard", { waitUntil: "networkidle" });
  }

  /** Títulos de todos os cartões de diagnóstico visíveis na tela. */
  tituloAlerta(titulo: string) {
    return this.page.locator("h3", { hasText: titulo });
  }

  alertaAnomalia(nomeCategoria: string) {
    return this.tituloAlerta(`Gasto fora do padrão em ${nomeCategoria}`);
  }

  get graficosBloqueadosCard() {
    return this.page.getByText("é um recurso do plano Pro vitalício.").first();
  }

  get linkUpgrade() {
    return this.page.getByRole("link", { name: "Fazer upgrade" });
  }
}
