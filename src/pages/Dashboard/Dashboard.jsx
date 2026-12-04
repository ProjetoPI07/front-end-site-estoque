import { useState } from "react";
import Card, { PageHeader } from "../../components/ui/Card";
import { useDados } from "../../context/AppContext";
import { formatarMoeda } from "../../utils/formatacao";
import { totalCobrancaEmCentavos } from "../../utils/cobranca";
import "./Dashboard.css";
import FiltroPeriodo from "./FiltroPeriodo";
import { classificarPecas, compararTrimestres, situacaoMeta } from "../../utils/dashboard";

const moeda = (centavos) => `R$ ${formatarMoeda(centavos / 100)}`;

function intervalo({ periodo, dia }, hoje) {
  const [ano, mes] = hoje.split("-").map(Number);
  const inicio = periodo === "dia" ? dia : periodo === "ano" ? `${ano}-01-01`
    : new Date(ano, mes - Number(periodo), 1).toLocaleDateString("sv-SE");
  return { inicio, fim: periodo === "dia" ? dia : hoje };
}

function resumir(cobrancas, { inicio, fim }) {
  const noPeriodo = data => data.slice(0, 10) >= inicio && data.slice(0, 10) <= fim;
  const vendasPorDia = new Map();
  let maior = null, recebido = 0, esperado = 0, debito = 0, abertas = 0;
  for (const venda of cobrancas) {
    const total = totalCobrancaEmCentavos(venda);
    const pagoAte = (n) => Math.round(total * n / venda.parcelas);
    let pagas = 0;
    for (const pagamento of venda.pagamentos) {
      const anterior = pagoAte(pagas);
      pagas += pagamento.parcelas;
      if (noPeriodo(pagamento.data)) recebido += pagoAte(pagas) - anterior;
    }
    if (pagas < venda.parcelas) {
      abertas++;
      debito += total - pagoAte(pagas);
    }
    if (noPeriodo(venda.vencimento)) esperado += total;
    const dia = venda.dataVenda.slice(0, 10);
    if (dia <= fim) vendasPorDia.set(dia, (vendasPorDia.get(dia) ?? 0) + total);
    if (!noPeriodo(venda.dataVenda)) continue;
    if (!maior || total > maior.total) maior = { total, cliente: venda.cliente };
  }
  return { vendasPorDia, maior, recebido, esperado, debito, abertas };
}

function Indicador({ titulo, valor, nota, atingido, alerta }) {
  return <Card className={`dash-card${alerta ? " dash-card--debito" : ""}`}>
    <h2>{titulo}</h2>
    <strong className={atingido ? "dash-meta" : undefined}>{valor}</strong>
    <p>{nota}</p>
  </Card>;
}

function RankingPecas({ cobrancas, hoje }) {
  const [filtro, setFiltro] = useState({ periodo: "1", dia: hoje });
  const { ranking, total } = classificarPecas(cobrancas, intervalo(filtro, hoje));
  return <Card className="dash-card dash-ranking">
    <div className="dash-ranking-cabecalho">
      <div>
        <h2>Peças mais vendidas</h2>
        <p>As cinco primeiras por unidades vendidas.<br />A participação considera todas as peças do período.</p>
      </div>
      <FiltroPeriodo valor={filtro} aplicar={setFiltro} hoje={hoje} />
    </div>
    {total > 0 ? <>
      <div className="dash-legenda"><span>Peça · Quantidade</span><span>Participação</span></div>
      <ol>{ranking.slice(0, 5).map((item, i) => {
        const percentual = item.quantidade / total;
        const preco = `${item.nome} · ${moeda(Math.round(item.valorUnitario * 100))}`;
        return <li key={item.pecaId}>
          <span className="dash-posicao">{String(i + 1).padStart(2, "0")}</span>
          <div className="dash-item">
            <div className="dash-detalhes"><span>{item.nome} · {item.quantidade} un.</span>
              <b>{percentual.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 1 })}</b></div>
            <div className="dash-trilho" tabIndex={0} role="img" aria-label={`Último preço unitário: ${preco}`}>
              <div className="dash-barra" style={{ width: `${percentual * 100}%` }} />
              <span className="dash-preco">{preco}</span>
            </div>
          </div>
        </li>;
      })}</ol>
    </> : <p>Nenhuma peça vendida no período.</p>}
  </Card>;
}

function LinhaTrimestral({ fim, serie, variacao }) {
  const [ativo, setAtivo] = useState(null);
  const passoBruto = Math.max(1, ...serie.map(p => p.valor / 400));
  const ordem = 10 ** Math.floor(Math.log10(passoBruto));
  const passo = [1, 2, 5, 10].find(n => n * ordem >= passoBruto) * ordem;
  const pontos = serie.map((p, i) => ({
    ...p, x: 72 + i * 112, y: 165 - p.valor / (400 * passo) * 120,
    detalhe: p.temRegistros ? `Total vendido: ${moeda(p.valor)}` : "Ainda não houve vendas registradas",
  }));
  const atual = serie[3];
  const curva = pontos.map(({ x, y }, i) => {
    if (!i) return `M ${x} ${y}`;
    const ultimo = pontos[i - 1];
    const meio = (ultimo.x + x) / 2;
    return `C ${meio} ${ultimo.y}, ${meio} ${y}, ${x} ${y}`;
  }).join(" ");
  return <>
    <p>Total vendido · {atual.rotulo} · até {fim.split("-").reverse().join("/")}</p>
    <strong className="dash-total-tri">{moeda(atual.valor)}</strong>
    <p className="dash-comparacao">{variacao === null ? "Sem vendas no período anterior para comparação" : <>
      <b data-tendencia={Math.sign(variacao)}>{variacao.toLocaleString("pt-BR", { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 })}</b>
      {" "}em relação ao mesmo período do trimestre anterior
    </>}</p>
    <svg viewBox="24 37 396 169" preserveAspectRatio="xMinYMin meet" role="group" aria-label="Vendas trimestrais em reais">
    <defs><linearGradient id="dash-area" x2="0" y2="1">
      <stop stopColor="#2563eb" stopOpacity=".2" />
      <stop offset="1" stopColor="#2563eb" stopOpacity=".02" />
    </linearGradient></defs>
    {[0, 1, 2, 3, 4].map(i => <g key={i}>
      <line x1="72" x2="408" y1={165 - i * 30} y2={165 - i * 30} stroke="#e1e3e6" strokeDasharray="3 4" />
      {i > 0 && <text className="dash-rotulo-eixo" x="24" y={169 - i * 30} textAnchor="start">R$ {i * passo >= 1000 ? `${(i * passo / 1000).toLocaleString("pt-BR")}k` : i * passo}</text>}
    </g>)}
    <path d={`${curva} L 408 165 H 72 Z`} fill="url(#dash-area)" />
    <path className="dash-linha" d={curva} />
    {pontos.map(({ x, y, rotulo, valor, detalhe }, i) => <g key={rotulo}>
      {valor !== 0 && <text className="dash-valor-ponto" x={x} y={y < 64 ? y + 20 : y - 9}
        textAnchor={i === 0 ? "start" : i === pontos.length - 1 ? "end" : "middle"}>{moeda(valor)}</text>}
      <circle className="dash-ponto" cx={x} cy={y} r="4.5" tabIndex={0} role="img"
        aria-label={`${rotulo} — ${detalhe}`}
        onPointerEnter={() => setAtivo(i)} onPointerLeave={() => setAtivo(null)}
        onFocus={() => setAtivo(i)} onBlur={() => setAtivo(null)}
        onClick={() => setAtivo(i)} onKeyDown={e => { if (e.key === "Escape") setAtivo(null); }} />
      <text className="dash-rotulo-eixo" x={x} y="189" textAnchor={i === 3 ? "end" : "middle"}>{rotulo}</text>
    </g>)}
    {ativo !== null && <g className="dash-tooltip" aria-hidden="true" transform={`translate(${Math.max(26, Math.min(176, pontos[ativo].x - 120))},${pontos[ativo].y < 94 ? pontos[ativo].y + 10 : pontos[ativo].y - 54})`}>
      <rect className="dash-tooltip-caixa" width="240" height="45" rx="7" />
      <g transform="translate(19 12)">
        <circle r="8" fill="#e7efff" stroke="#315bad" strokeWidth="1.3" />
        <text className="dash-tooltip-cifrao" y="4" textAnchor="middle">$</text>
      </g>
      <text x="35" y="16">{pontos[ativo].rotulo}</text>
      <text x="10" y="35">{pontos[ativo].detalhe}</text>
    </g>}
  </svg></>;
}

export default function Dashboard() {
  const { cobrancas } = useDados();
  const hoje = new Date().toLocaleDateString("sv-SE");
  const [filtro, setFiltro] = useState({ periodo: "1", dia: hoje });
  const datas = intervalo(filtro, hoje);
  const { vendasPorDia, maior, recebido, esperado, debito, abertas } = resumir(cobrancas, datas);
  const { ranking } = classificarPecas(cobrancas, datas);
  const trimestre = compararTrimestres(vendasPorDia, datas.fim);
  const lider = ranking[0];
  const meta = situacaoMeta(recebido, esperado);
  return <div className="dashboard">
    <PageHeader titulo="Dashboard" sobretitulo="Vendas e recebimentos" subtitulo="Acompanhe os resultados do período selecionado.">
      <FiltroPeriodo valor={filtro} aplicar={setFiltro} hoje={hoje} />
    </PageHeader>
    <section className="dash-kpis" aria-label="Indicadores">
      <Indicador titulo="Item mais vendido" valor={lider?.nome ?? "Sem vendas"} nota={`${lider?.quantidade ?? 0} unidades no período`} />
      <Indicador titulo="Maior venda do período" valor={maior ? moeda(maior.total) : "Sem vendas"} nota={maior?.cliente} />
      <Indicador alerta titulo="Valores em débito" valor={moeda(debito)} nota={`${abertas} cobrança(s) em aberto hoje`} />
      <Indicador titulo="Valor recebido no período" valor={moeda(recebido)} atingido={meta === "Atingido"}
        nota={esperado ? `Esperado pelos vencimentos: ${moeda(esperado)} · ${meta}` : meta} />
    </section>
    <section className="dash-graficos" aria-label="Gráficos de vendas">
      <Card className="dash-card dash-card--crescimento">
        <h2>Crescimento trimestral de vendas</h2>
        <LinhaTrimestral key={datas.fim} fim={datas.fim} {...trimestre} />
      </Card>
      <RankingPecas cobrancas={cobrancas} hoje={hoje} />
    </section>
  </div>;
}
