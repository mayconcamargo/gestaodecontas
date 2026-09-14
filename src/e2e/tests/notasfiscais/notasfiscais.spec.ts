import { test, expect } from "../../fixtures/fixtures";
import { NotasFiscaisPage } from "../../pages/NotasFiscaisPage";

// Cobre só a UI do modal de importação (abrir/fechar, abas, validações). O
// parsing em si (extrair produtos/valores de um texto de PDF) já é testado
// à parte, isolado e sem `page`, em notasfiscais/parser.spec.ts — fabricar
// aqui um PDF binário de verdade só pra isso duplicaria aquela cobertura
// com um teste mais lento e frágil, sem ganho real.
test.describe("Notas Fiscais — modal de importação", () => {
  test("abre e fecha o modal (clique fora e botão Fechar)", async ({ contaNova, page }) => {
    const notas = new NotasFiscaisPage(page);
    await notas.abrir();
    await notas.abrirModal();
    await expect(notas.modal).toBeVisible();

    // O modal só fecha por clique no backdrop ou no "X" — não tem handler de Escape.
    await page.mouse.click(5, 5);
    await expect(notas.modal).not.toBeVisible();

    await notas.abrirModal();
    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(notas.modal).not.toBeVisible();
  });

  test("alterna para a aba Scan QR Code e mostra o aviso de 'em breve'", async ({ contaNova, page }) => {
    const notas = new NotasFiscaisPage(page);
    await notas.abrir();
    await notas.abrirModal();

    await page.click('button:has-text("Scan QR Code")');
    await expect(page.getByText("Escanear QR Code, em breve")).toBeVisible();

    await page.click('button:has-text("Upload PDF")');
    await expect(page.getByText("Escolher arquivo")).toBeVisible();
  });

  test("clicar em Processar sem selecionar arquivo mostra erro", async ({ contaNova, page }) => {
    const notas = new NotasFiscaisPage(page);
    await notas.abrir();
    await notas.abrirModal();

    await page.click('button:has-text("Processar")');
    await expect(page.getByText("Selecione um arquivo PDF primeiro.")).toBeVisible();
  });

  test("PDF corrompido/ilegível mostra mensagem de erro clara, sem travar", async ({ contaNova, page }) => {
    const notas = new NotasFiscaisPage(page);
    await notas.abrir();
    await notas.abrirModal();

    await notas.enviarArquivo("nota-invalida.pdf", "isso não é um PDF de verdade");
    await expect(page.getByText("Não foi possível ler esse PDF. Confira se o arquivo não está corrompido.")).toBeVisible();
  });
});
