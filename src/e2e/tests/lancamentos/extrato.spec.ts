import { test, expect } from "@playwright/test";
import { parseOfx, parseCsv, parseExtrato } from "@/lib/extrato";

// Testes de lógica pura (parser de OFX/CSV) — não usam `page`, rodam
// instantâneo dentro do `npx playwright test` normal.

function stmttrn(campos: { tipo?: string; data?: string; valor?: string; fitid?: string; memo?: string; nome?: string }) {
  const linhas = ["<STMTTRN>"];
  if (campos.tipo !== undefined) linhas.push(`<TRNTYPE>${campos.tipo}`);
  if (campos.data !== undefined) linhas.push(`<DTPOSTED>${campos.data}`);
  if (campos.valor !== undefined) linhas.push(`<TRNAMT>${campos.valor}`);
  if (campos.fitid !== undefined) linhas.push(`<FITID>${campos.fitid}`);
  if (campos.memo !== undefined) linhas.push(`<MEMO>${campos.memo}`);
  if (campos.nome !== undefined) linhas.push(`<NAME>${campos.nome}`);
  linhas.push("</STMTTRN>");
  return linhas.join("\n");
}

function envolverOfx(...blocos: string[]) {
  return `OFXHEADER:100\nDATA:OFXSGML\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>\n${blocos.join("\n")}\n</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
}

test.describe("parseOfx — tabela de decisão", () => {
  test("transação completa com valor negativo (débito) é importada com todos os campos", () => {
    const ofx = envolverOfx(stmttrn({ tipo: "DEBIT", data: "20260601120000[-3:GMT]", valor: "-45.90", fitid: "ABC123", memo: "MERCADO XYZ" }));
    const r = parseOfx(ofx);
    expect(r.erro).toBeUndefined();
    expect(r.transacoes).toEqual([{ data: "2026-06-01", descricao: "MERCADO XYZ", valor: 45.9, fitid: "ABC123" }]);
  });

  test("valor positivo (crédito) é ignorado — só importamos gastos", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", valor: "1500.00", fitid: "X1", memo: "SALARIO" }));
    const r = parseOfx(ofx);
    expect(r.transacoes).toHaveLength(0);
    expect(r.erro).toBeDefined();
  });

  test("valor zero é ignorado", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", valor: "0.00", fitid: "X1", memo: "TARIFA" }));
    expect(parseOfx(ofx).transacoes).toHaveLength(0);
  });

  test("sem DTPOSTED, a transação é descartada", () => {
    const ofx = envolverOfx(stmttrn({ valor: "-10.00", fitid: "X1", memo: "TESTE" }));
    expect(parseOfx(ofx).transacoes).toHaveLength(0);
  });

  test("sem TRNAMT, a transação é descartada", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", fitid: "X1", memo: "TESTE" }));
    expect(parseOfx(ofx).transacoes).toHaveLength(0);
  });

  test("sem FITID, importa com fitid nulo (não trava a importação)", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", valor: "-20.00", memo: "SEM FITID" }));
    const r = parseOfx(ofx);
    expect(r.transacoes).toEqual([{ data: "2026-06-01", descricao: "SEM FITID", valor: 20, fitid: null }]);
  });

  test("sem MEMO mas com NAME, usa NAME como descrição", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", valor: "-20.00", fitid: "X1", nome: "POSTO SHELL" }));
    expect(parseOfx(ofx).transacoes[0].descricao).toBe("POSTO SHELL");
  });

  test("sem MEMO nem NAME, usa descrição genérica", () => {
    const ofx = envolverOfx(stmttrn({ data: "20260601", valor: "-20.00", fitid: "X1" }));
    expect(parseOfx(ofx).transacoes[0].descricao).toBe("Transação importada");
  });

  test("múltiplas transações no mesmo arquivo são todas processadas", () => {
    const ofx = envolverOfx(
      stmttrn({ data: "20260601", valor: "-20.00", fitid: "X1", memo: "A" }),
      stmttrn({ data: "20260602", valor: "-30.00", fitid: "X2", memo: "B" }),
      stmttrn({ data: "20260603", valor: "500.00", fitid: "X3", memo: "CREDITO (ignorado)" }),
    );
    const r = parseOfx(ofx);
    expect(r.transacoes).toHaveLength(2);
    expect(r.transacoes.map((t) => t.descricao)).toEqual(["A", "B"]);
  });

  test("arquivo sem nenhum <STMTTRN> retorna erro e lista vazia", () => {
    const r = parseOfx("isso não é um arquivo OFX de verdade");
    expect(r.transacoes).toHaveLength(0);
    expect(r.erro).toBeDefined();
  });

  test("arquivo OFX real (banco de verdade, tags tudo numa linha só) — extrai só os 3 débitos", () => {
    // fornecido pelo usuário como fixture real, formato OFX 1.x (SGML) típico
    // de banco brasileiro: cada <STMTTRN>...</STMTTRN> numa única linha.
    const ofxReal = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><DTSERVER>20260806100000[-3:BRT]<LANGUAGE>POR</SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><TRNUID>1><STATUS><CODE>0<SEVERITY>INFO</STATUS>
<STMTRS><CURDEF>BRL
<BANKACCTFROM><BANKID>341<BRANCHID>1234<ACCTID>12345678<ACCTTYPE>CHECKING</BANKACCTFROM>
<BANKTRANLIST><DTSTART>20260701000000<DTEND>20260731235959
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260701100000<TRNAMT>5000.00<FITID>202607010001<MEMO>Salario Empresa Exemplo</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260702143000<TRNAMT>-89.90<FITID>202607020001<MEMO>Supermercado Alfa</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260703121500<TRNAMT>-45.00<FITID>202607030001<MEMO>Posto de Combustivel</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260705184500<TRNAMT>-120.50<FITID>202607050001<MEMO>Restaurante</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260710120000<TRNAMT>350.00<FITID>202607100001<MEMO>PIX Recebido Joao Silva</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>5094.60<DTASOF>20260731235959</LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

    const r = parseOfx(ofxReal);
    expect(r.erro).toBeUndefined();
    expect(r.transacoes).toEqual([
      { data: "2026-07-02", descricao: "Supermercado Alfa", valor: 89.9, fitid: "202607020001" },
      { data: "2026-07-03", descricao: "Posto de Combustivel", valor: 45, fitid: "202607030001" },
      { data: "2026-07-05", descricao: "Restaurante", valor: 120.5, fitid: "202607050001" },
    ]);
  });
});

test.describe("parseCsv — tabela de decisão", () => {
  test("CSV com ponto e vírgula, cabeçalho em português, data BR e valor com milhar — importa corretamente", () => {
    // ponto e vírgula, não vírgula: valor com milhar/decimal em formato BR ("-1.234,56") usa
    // vírgula como separador decimal, então precisa de outro caractere como delimitador de coluna
    // — é exatamente por isso que bancos brasileiros exportam CSV com ; em vez de , (ambiguidade real).
    const csv = "Data;Descrição;Valor\n01/06/2026;Mercado XYZ;-1.234,56\n";
    const r = parseCsv(csv);
    expect(r.erro).toBeUndefined();
    expect(r.transacoes).toEqual([
      { data: "2026-06-01", descricao: "Mercado XYZ", valor: 1234.56, fitid: expect.stringMatching(/^csv:/) },
    ]);
  });

  test("CSV com ponto e vírgula (padrão de banco BR) é detectado e parseado", () => {
    const csv = "Data;Histórico;Valor\n15/03/2026;Posto Shell;-89,90\n";
    const r = parseCsv(csv);
    expect(r.transacoes).toEqual([
      { data: "2026-03-15", descricao: "Posto Shell", valor: 89.9, fitid: expect.stringMatching(/^csv:/) },
    ]);
  });

  test("data em formato ISO (AAAA-MM-DD) também é reconhecida", () => {
    const csv = "data,descricao,valor\n2026-06-01,Farmácia,-30,00\n";
    expect(parseCsv(csv).transacoes[0].data).toBe("2026-06-01");
  });

  test("valor positivo (crédito) é ignorado", () => {
    const csv = "data,descricao,valor\n01/06/2026,Salário,5000,00\n";
    expect(parseCsv(csv).transacoes).toHaveLength(0);
  });

  test("linha com data inválida é descartada, mas as outras linhas válidas continuam", () => {
    const csv = "data,descricao,valor\n99/99/9999,Ruim,-10,00\n01/06/2026,Boa,-20,00\n";
    const r = parseCsv(csv);
    expect(r.transacoes).toHaveLength(1);
    expect(r.transacoes[0].descricao).toBe("Boa");
  });

  test("cabeçalho não reconhecido (colunas em outro idioma/formato) retorna erro claro", () => {
    const csv = "col_a,col_b,col_c\n01/06/2026,X,-10,00\n";
    const r = parseCsv(csv);
    expect(r.transacoes).toHaveLength(0);
    expect(r.erro).toMatch(/não reconhecemos/i);
  });

  test("arquivo com só o cabeçalho (sem linhas de dados) retorna erro", () => {
    const r = parseCsv("data,descricao,valor\n");
    expect(r.transacoes).toHaveLength(0);
    expect(r.erro).toBeDefined();
  });

  test("descrição entre aspas contendo o delimitador não quebra o parser", () => {
    const csv = 'data,descricao,valor\n01/06/2026,"Mercado, Loja 2",-50,00\n';
    const r = parseCsv(csv);
    expect(r.transacoes[0].descricao).toBe("Mercado, Loja 2");
  });
});

test.describe("parseCsv — fitid sintético (dedupe de reimportação)", () => {
  // CSV não tem um ID único de transação vindo do banco (como o FITID do
  // OFX) — pra ainda assim detectar "esse arquivo já foi importado" e
  // reaproveitar a mesma dedupe (índice único user_id+fitid), geramos um
  // fitid a partir de nome do arquivo + data + descrição + valor.
  const csv = "data,descricao,valor\n01/06/2026,Mercado,-50,00\n";

  test("mesmo arquivo (nome + conteúdo) parseado duas vezes gera o mesmo fitid — reimportação é detectável", () => {
    const r1 = parseCsv(csv, "extrato-junho.csv");
    const r2 = parseCsv(csv, "extrato-junho.csv");
    expect(r1.transacoes[0].fitid).toBe(r2.transacoes[0].fitid);
  });

  test("mesma transação em arquivos com nomes diferentes gera fitids diferentes", () => {
    const r1 = parseCsv(csv, "extrato-junho.csv");
    const r2 = parseCsv(csv, "extrato-julho.csv");
    expect(r1.transacoes[0].fitid).not.toBe(r2.transacoes[0].fitid);
  });

  test("mesmo arquivo, transações com valores diferentes geram fitids diferentes", () => {
    const csvA = "data,descricao,valor\n01/06/2026,Mercado,-50,00\n";
    const csvB = "data,descricao,valor\n01/06/2026,Mercado,-51,00\n";
    const rA = parseCsv(csvA, "extrato.csv");
    const rB = parseCsv(csvB, "extrato.csv");
    expect(rA.transacoes[0].fitid).not.toBe(rB.transacoes[0].fitid);
  });

  test("todo fitid sintético de CSV vem prefixado com 'csv:' (nunca colide com FITID de banco)", () => {
    const r = parseCsv(csv, "extrato.csv");
    expect(r.transacoes[0].fitid).toMatch(/^csv:/);
  });
});

test.describe("parseExtrato — despachante por extensão/conteúdo", () => {
  test("arquivo .ofx sempre usa o parser OFX, mesmo com conteúdo estranho", () => {
    const r = parseExtrato("extrato.OFX", envolverOfx(stmttrn({ data: "20260601", valor: "-10.00", fitid: "X1", memo: "A" })));
    expect(r.transacoes).toHaveLength(1);
  });

  test("arquivo .csv sempre usa o parser CSV", () => {
    const r = parseExtrato("extrato.csv", "data,descricao,valor\n01/06/2026,A,-10,00\n");
    expect(r.transacoes).toHaveLength(1);
  });

  test("sem extensão reconhecida, mas conteúdo tem marcador OFX — usa parser OFX", () => {
    const r = parseExtrato("arquivo_sem_extensao", envolverOfx(stmttrn({ data: "20260601", valor: "-10.00", fitid: "X1", memo: "A" })));
    expect(r.transacoes).toHaveLength(1);
  });

  test("sem extensão reconhecida e sem marcador OFX — cai para o parser CSV", () => {
    const r = parseExtrato("arquivo_sem_extensao", "data,descricao,valor\n01/06/2026,A,-10,00\n");
    expect(r.transacoes).toHaveLength(1);
  });
});
