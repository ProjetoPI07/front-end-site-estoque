import test from "node:test";
import assert from "node:assert/strict";
import { classificarPecas, compararTrimestres, situacaoMeta } from "../src/utils/dashboard.js";

test("compara acumulados até o mesmo dia sem truncar as barras históricas", () => {
  const vendas = new Map([["2026-02-05", 100], ["2026-02-06", 200], ["2026-05-05", 120], ["2026-05-06", 300]]);
  const { serie, variacao } = compararTrimestres(vendas, "2026-05-05");
  assert.deepEqual(serie.slice(-2).map(p => p.valor), [300, 120]);
  assert.equal(variacao, 0.2);
});

test("fechamento do mês inclui o último dia do mês equivalente no ano anterior ao corte de janeiro", () => {
  const vendas = new Map([["2025-10-31", 100], ["2025-11-01", 100], ["2026-01-31", 150]]);
  assert.equal(compararTrimestres(vendas, "2026-01-31").variacao, 0.5);
});

test("sem previsão a meta não é atingida mesmo havendo recebimento", () => {
  for (const recebido of [0, 200]) assert.equal(situacaoMeta(recebido, 0), "Sem previsão no período");
  assert.equal(situacaoMeta(100, 100), "Atingido");
  assert.equal(situacaoMeta(99, 100), "Abaixo do esperado");
});

test("ranking agrega vendas do período e desempata por nome", () => {
  const venda = (dataVenda, nome, quantidade) => ({ dataVenda, itens: [{ nome, pecaId: nome === "Sensor" ? 1 : 2, quantidade }] });
  const { ranking, total } = classificarPecas([
    venda("2026-05-01", "Sensor", 3), venda("2026-05-02", "Correia", 2),
    venda("2026-05-03", "Correia", 1), venda("2026-04-30", "Sensor", 10),
  ], { inicio: "2026-05-01", fim: "2026-05-03" });
  assert.equal(total, 6);
  assert.deepEqual(ranking.map(p => p.nome), ["Correia", "Sensor"]);
});
