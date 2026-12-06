import StatusPill from "../ui/StatusPill";
import ProgressBar from "../ui/ProgressBar";
import Button from "../ui/Button";
import {
  rotuloCobranca,
  statusCobranca,
} from "../../utils/status";
import { dataIsoParaBr, formatarMoeda, formatarTelefoneExibicao } from "../../utils/formatacao";
import { totalCobrancaEmCentavos } from "../../utils/cobranca";
import "./CobrancaCard.css";

export default function CobrancaCard({
  cobranca,
  onBaixarParcela,
  onBaixaTotal,
  onMarcarComoNaoPago,
  onEditar,
}) {
  const status = statusCobranca(cobranca);
  const pago = status === "pago";
  const progresso = (cobranca.parcelasPagas / cobranca.parcelas) * 100;
  const podeBaixarParcela =
    !pago &&
    cobranca.parcelas > 1 &&
    cobranca.parcelasPagas < cobranca.parcelas;

  return (
    <article className={`cobranca-card cobranca-card--${status}`}>
      <div className="cobranca-card__corpo">
        <div className="cobranca-card__topo">
          <div className="cobranca-card__cliente">
            <p className="cobranca-card__rotulo">Cliente</p>
            <h3 className="cobranca-card__nome">{cobranca.cliente}</h3>
            <p className="cobranca-card__contato">
              {cobranca.documento} · {formatarTelefoneExibicao(cobranca.telefone)}
            </p>
          </div>
          <StatusPill tipo={status}>{rotuloCobranca(cobranca)}</StatusPill>
        </div>

        <p className="cobranca-card__total">
          <span className="cobranca-card__rotulo">Valor total da cobrança</span>
          <strong>R$ {formatarMoeda(totalCobrancaEmCentavos(cobranca) / 100)}</strong>
        </p>

        <ul className="cobranca-card__itens">
          {cobranca.itens.map((item) => (
            <li
              className="cobranca-card__item"
              key={`${item.pecaId}-${item.nome}`}
            >
              <strong>{item.quantidade}x</strong> {item.nome}
            </li>
          ))}
        </ul>

        <div className="cobranca-card__info">
          <div>
            <span>Vendedor</span>
            <strong>{cobranca.vendedor || "Não informado"}</strong>
          </div>
          <div>
            <span>Forma de venda</span>
            <strong>{cobranca.formaVenda}</strong>
          </div>
          <div>
            <span>Vencimento</span>
            <strong>{dataIsoParaBr(cobranca.vencimento)}</strong>
          </div>
        </div>

        <div className="cobranca-card__progresso">
          <div className="cobranca-card__progresso-topo">
            <span>Parcelas pagas</span>
            <strong>
              {cobranca.parcelasPagas} de {cobranca.parcelas}
            </strong>
          </div>
          <ProgressBar
            valor={progresso}
            tom={pago ? "pago" : "aberto"}
            rotulo={`Parcelas pagas de ${cobranca.cliente}`}
          />
        </div>
      </div>

      {pago ? (
        <p className="cobranca-card__historico">
          Pagamento concluído · mantido no histórico
        </p>
      ) : null}
      <div className="cobranca-card__acoes">
        {!pago && podeBaixarParcela ? (
          <Button
            variante="secundaria"
            className="botao--compacto"
            onClick={() => onBaixarParcela?.(cobranca)}
          >
            Registrar parcela paga
          </Button>
        ) : null}
        {!pago ? (
          <Button
            variante="primaria"
            className="botao--compacto"
            onClick={() => onBaixaTotal?.(cobranca)}
          >
            Marcar como pago
          </Button>
        ) : (
          <Button
            variante="secundaria"
            className="botao--compacto"
            onClick={() => onMarcarComoNaoPago?.(cobranca)}
          >
            Marcar como não pago
          </Button>
        )}
        <Button
          variante="secundaria"
          className="botao--compacto"
          icone="pencil"
          iconePosicao="esquerda"
          onClick={() => onEditar?.(cobranca)}
        >
          Editar cobrança
        </Button>
      </div>
    </article>
  );
}
