import { useState } from "react";
import Button from "../ui/Button";
import { DateField, SelectField } from "../ui/Fields";
import Modal from "../ui/Modal";
import { dataIsoParaBr } from "../../utils/formatacao";
import { dataBrParaIso, dataNaoAnteriorHoje } from "../../utils/validacao";
import {
  FORMAS_DE_VENDA,
  PARCELAS_MAX,
} from "../../utils/validacaoCobranca";

const OPCOES_PARCELAS = Array.from({ length: PARCELAS_MAX }, (_, indice) => ({
  valor: String(indice + 1),
  rotulo: `${indice + 1}x`,
}));

export default function EditarCondicoesCobranca({
  cobranca,
  onCancelar,
  onSalvar,
}) {
  const [formaVenda, setFormaVenda] = useState(cobranca.formaVenda);
  const [parcelas, setParcelas] = useState(String(cobranca.parcelas));
  const [dataLimite, setDataLimite] = useState(
    dataIsoParaBr(cobranca.vencimento),
  );
  const [erro, setErro] = useState("");

  const salvar = (evento) => {
    evento.preventDefault();
    const numeroParcelas = Number(parcelas);
    const vencimento = dataBrParaIso(dataLimite);

    if (!FORMAS_DE_VENDA.includes(formaVenda)) {
      setErro("Selecione uma forma de venda válida.");
      return;
    }
    if (
      !Number.isInteger(numeroParcelas) ||
      numeroParcelas < 1 ||
      numeroParcelas > PARCELAS_MAX ||
      (formaVenda === "Pix" && numeroParcelas !== 1)
    ) {
      setErro("Informe uma quantidade de parcelas válida.");
      return;
    }
    if (numeroParcelas < cobranca.parcelasPagas) {
      setErro("O total de parcelas não pode ser menor que as já pagas.");
      return;
    }
    if (
      formaVenda === "Pix" &&
      cobranca.formaVenda !== "Pix" &&
      cobranca.parcelasPagas > 0
    ) {
      setErro("Marque a cobrança como não paga antes de convertê-la para Pix.");
      return;
    }
    if (!vencimento || !dataNaoAnteriorHoje(vencimento)) {
      setErro("Informe uma data limite válida, igual ou posterior a hoje.");
      return;
    }

    onSalvar({
      formaVenda,
      parcelas: numeroParcelas,
      vencimento,
    });
  };

  return (
    <Modal
      titulo="Editar cobrança"
      subtitulo={`Atualize as condições da cobrança de ${cobranca.cliente}.`}
      onFechar={onCancelar}
      largura="560px"
      acoes={
        <>
          <Button variante="secundaria" onClick={onCancelar}>
            Cancelar
          </Button>
          <Button variante="primaria" type="submit" form="editar-cobranca-form">
            Salvar alterações
          </Button>
        </>
      }
    >
      <form id="editar-cobranca-form" onSubmit={salvar} noValidate>
        <div className="editar-cobranca__campos">
          <SelectField
            label="Forma de venda"
            value={formaVenda}
            onChange={(valor) => {
              setFormaVenda(valor);
              if (valor === "Pix") setParcelas("1");
              setErro("");
            }}
            opcoes={FORMAS_DE_VENDA}
          />
          <SelectField
            label="Quantidade de parcelas"
            value={parcelas}
            disabled={formaVenda === "Pix"}
            onChange={(valor) => {
              setParcelas(valor);
              setErro("");
            }}
            opcoes={OPCOES_PARCELAS}
          />
          <DateField
            label="Data limite (vencimento)"
            value={dataLimite}
            onChange={(valor) => {
              setDataLimite(valor);
              setErro("");
            }}
          />
        </div>
        {formaVenda === "Pix" ? (
          <p className="editar-cobranca__dica">
            Pix permite somente pagamento à vista.
          </p>
        ) : null}
        {erro ? (
          <p className="editar-cobranca__erro" role="alert">
            {erro}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
