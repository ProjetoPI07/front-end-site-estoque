export function classificarPecas(cobrancas, { inicio, fim }) {
  const pecas = new Map();
  let total = 0;
  for (const venda of cobrancas) {
    const data = venda.dataVenda.slice(0, 10);
    if (data < inicio || data > fim) continue;
    for (const item of venda.itens) {
      const peca = pecas.get(item.pecaId) ?? { ...item, quantidade: 0, ultimaVenda: "" };
      peca.quantidade += item.quantidade;
      if (data >= peca.ultimaVenda) {
        peca.valorUnitario = item.valorUnitario;
        peca.ultimaVenda = data;
      }
      pecas.set(item.pecaId, peca);
      total += item.quantidade;
    }
  }
  const ranking = [...pecas.values()].sort((a, b) =>
    b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR") || a.pecaId - b.pecaId);
  return { ranking, total };
}

export function situacaoMeta(recebido, esperado) {
  if (!esperado) return "Sem previsão no período";
  return recebido >= esperado ? "Atingido" : "Abaixo do esperado";
}

export function compararTrimestres(vendasPorDia, fim) {
  const [ano, mes, dia] = fim.split("-").map(Number);
  const inicio = Math.floor((mes - 1) / 3) * 3;
  const data = (m, d) => new Date(ano, m, d).toLocaleDateString("sv-SE");
  const somar = (de, ate) => {
    let valor = 0, temRegistros = false;
    for (const [chave, total] of vendasPorDia) if (chave >= de && chave <= ate) {
      valor += total;
      temRegistros = true;
    }
    return { valor, temRegistros };
  };
  const serie = Array.from({ length: 4 }, (_, i) => {
    const m = inicio - (3 - i) * 3;
    const de = data(m, 1);
    const rotulo = `${(Number(de.slice(5, 7)) + 2) / 3}º tri/${de.slice(2, 4)}`;
    return { rotulo, ...somar(de, i === 3 ? fim : data(m + 3, 0)) };
  });
  const ultimoDiaAnterior = new Date(ano, mes - 3, 0).getDate();
  const diaEquivalente = fim === data(mes, 0) ? ultimoDiaAnterior : Math.min(dia, ultimoDiaAnterior);
  const { valor: anterior } = somar(data(inicio - 3, 1), data(mes - 4, diaEquivalente));
  return { serie, variacao: anterior ? (serie[3].valor - anterior) / anterior : null };
}
