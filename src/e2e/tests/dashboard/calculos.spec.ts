import { test, expect } from "@playwright/test";
import { calcularResumo, calcularResumoBaseZero, gerarDiagnostico, gerarDiagnosticoBaseZero } from "@/lib/calculos";
import type { Categoria, Config, Lancamento, MetaCategoria } from "@/lib/types";

// Teste de lógica pura — não usa `page`/navegador, então não depende do
// webServer nem de conta/Supabase. Fica em src/e2e/ por convenção (todo
// teste do projeto mora aqui), mas roda instantâneo dentro do
// `npx playwright test` normal.

const CONFIG: Config = {
  pct_necessidades: 50, pct_desejos: 30, pct_prioridades: 20,
  modelo_orcamento: "50-30-20", menu_itens_ocultos: [], usar_patrimonio_como_renda: false, subconta_renda_id: null,
};
const RENDA = 10_000; // alta o bastante pra nenhum bucket estourar com os valores usados abaixo

function lancamento(valor: number, categoriaId = "cat-streaming", nome = "Streaming"): Lancamento {
  return {
    id: `l-${Math.random()}`, data: "2026-08-01", descricao: nome, valor,
    categoria_id: categoriaId, tipo: "variavel", pago: true, observacao: null,
    categorias: { id: categoriaId, nome, bucket: "desejo", cor: "#000" },
    subconta_saida_id: null, subconta_entrada_id: null,
    parcela_numero: null, parcela_total: null,
  };
}

function anomaliaDetectada(alertas: ReturnType<typeof gerarDiagnostico>, nomeCategoria: string) {
  return alertas.some((a) => a.titulo === `Gasto fora do padrão em ${nomeCategoria}`);
}

// ---- Tabela de decisão ----
// Condições: (A) existe média histórica > 0; (B) gasto do mês >= 3x a média;
// (C) diferença absoluta (gasto - média) >= R$ 50.
// Resultado: alerta de anomalia é gerado?
type Linha = {
  descricao: string;
  media: number | undefined; // undefined = sem entrada no mapa (sem histórico)
  gastoMes: number;
  espera: boolean;
};

const TABELA: Linha[] = [
  { descricao: "1: sem histórico nenhum (média ausente do mapa)", media: undefined, gastoMes: 300, espera: false },
  { descricao: "2: histórico existe, mas média é zero", media: 0, gastoMes: 300, espera: false },
  { descricao: "3: abaixo de 3x a média (2x) — não é anomalia", media: 100, gastoMes: 200, espera: false },
  { descricao: "4: exatamente no limiar (3.0x) e diferença grande — é anomalia (limiar inclusivo)", media: 100, gastoMes: 300, espera: true },
  { descricao: "5: acima de 3x, mas diferença absoluta pequena (< R$ 50) — não é anomalia", media: 10, gastoMes: 31, espera: false }, // 3.1x, diff = 21
  { descricao: "6: acima de 3x e diferença exatamente R$ 50 — é anomalia (mínimo inclusivo)", media: 20, gastoMes: 70, espera: true }, // 3.5x, diff = 50
  { descricao: "7: muito acima de 3x e diferença grande — é anomalia (caso óbvio)", media: 50, gastoMes: 1000, espera: true },
  { descricao: "8: levemente abaixo do limiar (2.99x) — não é anomalia", media: 100, gastoMes: 299, espera: false },
];

test.describe("gerarDiagnostico — detecção de anomalia por regra fixa (tabela de decisão)", () => {
  for (const linha of TABELA) {
    test(linha.descricao, () => {
      const lancamentos = [lancamento(linha.gastoMes)];
      const resumo = calcularResumo(lancamentos, RENDA, CONFIG);
      const medias = new Map<string, number>();
      if (linha.media !== undefined) medias.set("cat-streaming", linha.media);

      const alertas = gerarDiagnostico(resumo, lancamentos, medias);
      expect(anomaliaDetectada(alertas, "Streaming")).toBe(linha.espera);
    });
  }

  test("sem o parâmetro mediasHistoricas, nunca gera anomalia (comportamento antigo preservado)", () => {
    const lancamentos = [lancamento(10_000)]; // valor absurdo, só pra provar que não é isso que decide
    const resumo = calcularResumo(lancamentos, RENDA, CONFIG);
    const alertas = gerarDiagnostico(resumo, lancamentos); // sem terceiro argumento
    expect(anomaliaDetectada(alertas, "Streaming")).toBe(false);
  });

  test("sem renda cadastrada, anomalia ainda aparece (junto com o aviso de cadastrar renda)", () => {
    const lancamentos = [lancamento(300)]; // média 100 → 3x, anomalia
    const resumo = calcularResumo(lancamentos, 0, CONFIG); // renda = 0
    const medias = new Map([["cat-streaming", 100]]);

    const alertas = gerarDiagnostico(resumo, lancamentos, medias);
    expect(anomaliaDetectada(alertas, "Streaming")).toBe(true);
    expect(alertas.some((a) => a.titulo === "Cadastre sua renda do mês")).toBe(true);
  });

  test("duas categorias, só uma em anomalia — só ela aparece", () => {
    const lancamentos = [
      lancamento(300, "cat-streaming", "Streaming"),   // 3x de média 100 → anomalia
      lancamento(120, "cat-mercado", "Mercado"),        // 1.2x de média 100 → não é anomalia
    ];
    const resumo = calcularResumo(lancamentos, RENDA, CONFIG);
    const medias = new Map([["cat-streaming", 100], ["cat-mercado", 100]]);

    const alertas = gerarDiagnostico(resumo, lancamentos, medias);
    expect(anomaliaDetectada(alertas, "Streaming")).toBe(true);
    expect(anomaliaDetectada(alertas, "Mercado")).toBe(false);
  });
});

// ---------- Orçamento Base Zero ----------

function categoria(id: string, nome: string, bucket: Categoria["bucket"] = "desejo"): Categoria {
  return { id, nome, bucket, cor: "#000" };
}

function meta(categoriaId: string, valorPlanejado: number): MetaCategoria {
  return { id: `m-${categoriaId}`, categoria_id: categoriaId, valor_planejado: valorPlanejado };
}

const CAT_STREAMING = categoria("cat-streaming", "Streaming");
const CAT_MERCADO = categoria("cat-mercado", "Mercado", "necessidade");

test.describe("calcularResumoBaseZero", () => {
  test("gasto, meta e saldo calculados por categoria, só entram categorias com gasto ou meta", () => {
    const lancamentos = [lancamento(80, "cat-streaming", "Streaming")];
    const categorias = [CAT_STREAMING, CAT_MERCADO, categoria("cat-vazia", "Vazia")];
    const metas = [meta("cat-streaming", 100), meta("cat-mercado", 500)]; // Mercado tem meta mas nenhum gasto

    const resumo = calcularResumoBaseZero(lancamentos, RENDA, categorias, metas);

    expect(resumo.lista).toHaveLength(2); // "Vazia" (sem gasto nem meta) fica de fora
    const streaming = resumo.lista.find((r) => r.categoriaId === "cat-streaming")!;
    expect(streaming).toMatchObject({ gasto: 80, meta: 100, saldo: 20 });
    const mercado = resumo.lista.find((r) => r.categoriaId === "cat-mercado")!;
    expect(mercado).toMatchObject({ gasto: 0, meta: 500, saldo: 500 });
  });

  test("totalPlanejado soma todas as metas (mesmo de categoria sem gasto), naoAlocado e sobra batem com a renda", () => {
    const lancamentos = [lancamento(80, "cat-streaming", "Streaming")];
    const categorias = [CAT_STREAMING, CAT_MERCADO];
    const metas = [meta("cat-streaming", 100), meta("cat-mercado", 500)];

    const resumo = calcularResumoBaseZero(lancamentos, 1000, categorias, metas);

    expect(resumo.totalPlanejado).toBe(600);
    expect(resumo.naoAlocado).toBe(400); // 1000 - 600
    expect(resumo.totalGasto).toBe(80);
    expect(resumo.sobra).toBe(920); // 1000 - 80
  });

  test("categoria sem meta cadastrada entra com meta zero, não quebra a conta", () => {
    const lancamentos = [lancamento(50, "cat-streaming", "Streaming")];
    const resumo = calcularResumoBaseZero(lancamentos, RENDA, [CAT_STREAMING], []); // nenhuma meta salva

    expect(resumo.lista).toHaveLength(1);
    expect(resumo.lista[0]).toMatchObject({ gasto: 50, meta: 0, saldo: -50 });
    expect(resumo.totalPlanejado).toBe(0);
  });
});

test.describe("gerarDiagnosticoBaseZero", () => {
  test("sem renda cadastrada, avisa e para (não calcula o resto)", () => {
    const resumo = calcularResumoBaseZero([], 0, [], []);
    const alertas = gerarDiagnosticoBaseZero(resumo, []);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].titulo).toBe("Cadastre sua renda do mês");
  });

  test("renda sobrando sem categoria de destino — avisa 'Renda não alocada'", () => {
    const resumo = calcularResumoBaseZero([], 1000, [CAT_STREAMING], [meta("cat-streaming", 300)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, []);
    expect(alertas.some((a) => a.titulo === "Renda não alocada")).toBe(true);
  });

  test("planejado maior que a renda — avisa 'Planejado passou da renda'", () => {
    const resumo = calcularResumoBaseZero([], 1000, [CAT_STREAMING], [meta("cat-streaming", 1500)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, []);
    expect(alertas.some((a) => a.titulo === "Planejado passou da renda")).toBe(true);
  });

  test("planejado fecha exatamente com a renda — nenhum dos dois avisos aparece", () => {
    const resumo = calcularResumoBaseZero([], 1000, [CAT_STREAMING], [meta("cat-streaming", 1000)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, []);
    expect(alertas.some((a) => a.titulo === "Renda não alocada")).toBe(false);
    expect(alertas.some((a) => a.titulo === "Planejado passou da renda")).toBe(false);
  });

  test("gasto em categoria sem planejado definido gera aviso específico", () => {
    const lancamentos = [lancamento(50, "cat-streaming", "Streaming")];
    const resumo = calcularResumoBaseZero(lancamentos, 1000, [CAT_STREAMING], []); // nenhuma meta salva
    const alertas = gerarDiagnosticoBaseZero(resumo, lancamentos);
    expect(alertas.some((a) => a.titulo === "Streaming sem planejado definido")).toBe(true);
  });

  test("categoria estourou o planejado gera aviso com o nome certo", () => {
    const lancamentos = [lancamento(150, "cat-streaming", "Streaming")];
    const resumo = calcularResumoBaseZero(lancamentos, 1000, [CAT_STREAMING], [meta("cat-streaming", 100)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, lancamentos);
    expect(alertas.some((a) => a.titulo === "Streaming estourou o planejado")).toBe(true);
  });

  test("gastou mais do que ganhou no total gera o mesmo alerta crítico do 50/30/20", () => {
    const lancamentos = [lancamento(1200, "cat-streaming", "Streaming")];
    const resumo = calcularResumoBaseZero(lancamentos, 1000, [CAT_STREAMING], [meta("cat-streaming", 1200)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, lancamentos);
    expect(alertas.some((a) => a.titulo === "Você gastou mais do que ganhou")).toBe(true);
  });

  test("tudo dentro do planejado e renda 100% alocada — só o alerta 'bom' aparece", () => {
    const lancamentos = [lancamento(80, "cat-streaming", "Streaming")];
    const resumo = calcularResumoBaseZero(lancamentos, 100, [CAT_STREAMING], [meta("cat-streaming", 100)]);
    const alertas = gerarDiagnosticoBaseZero(resumo, lancamentos);
    expect(alertas).toHaveLength(1);
    expect(alertas[0]).toMatchObject({ nivel: "bom", titulo: "Mês dentro do planejado" });
  });

  test("detecção de anomalia por histórico funciona igual ao modelo 50/30/20", () => {
    const lancamentos = [lancamento(300, "cat-streaming", "Streaming")]; // 3x de média 100
    const resumo = calcularResumoBaseZero(lancamentos, RENDA, [CAT_STREAMING], [meta("cat-streaming", 1000)]);
    const medias = new Map([["cat-streaming", 100]]);
    const alertas = gerarDiagnosticoBaseZero(resumo, lancamentos, medias);
    expect(anomaliaDetectada(alertas, "Streaming")).toBe(true);
  });
});
