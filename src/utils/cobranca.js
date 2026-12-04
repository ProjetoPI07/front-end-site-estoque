export function totalCobrancaEmCentavos({ itens }) {
  return itens.reduce(
    (total, { valorUnitario, quantidade }) =>
      total + Math.round(valorUnitario * 100) * quantidade,
    0,
  );
}
