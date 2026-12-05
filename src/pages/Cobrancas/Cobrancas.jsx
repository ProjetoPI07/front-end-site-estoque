import { useEffect, useState } from "react";
import { PageHeader } from "../../components/ui/Card";
import Tabs from "../../components/ui/Tabs";
import ListaCobrancas from "../../components/cobrancas/ListaCobrancas";
import FormCobranca from "../../components/cobrancas/FormCobranca";
import ConfirmacaoBaixaTotal from "../../components/cobrancas/ConfirmacaoBaixaTotal";
import EditarCondicoesCobranca from "../../components/cobrancas/EditarCondicoesCobranca";
import { useDados } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import "./Cobrancas.css";

const ABAS = [
  { id: "registradas", rotulo: "Cobranças registradas", icone: "card" },
  { id: "cadastro", rotulo: "Cadastrar cobrança", icone: "plus" },
];

export default function Cobrancas() {
  const {
    cobrancas,
    baixarParcela,
    baixarTotal,
    marcarComoNaoPago,
    editarCobranca,
  } = useDados();
  const { mostrarToast } = useToast();
  const [aba, setAba] = useState("registradas");
  const [confirmacao, setConfirmacao] = useState(null);
  const [edicao, setEdicao] = useState(null);
  const [, setRelogio] = useState(0);

  useEffect(() => {
    const intervalo = window.setInterval(
      () => setRelogio((valor) => valor + 1),
      60000,
    );

    return () => window.clearInterval(intervalo);
  }, []);

  const confirmarBaixaTotal = () => {
    if (!confirmacao) return;
    baixarTotal(confirmacao.id);
    setConfirmacao(null);
  };

  const salvarEdicao = (dados) => {
    editarCobranca(edicao.id, dados);
    mostrarToast("sucesso", "Cobrança atualizada com sucesso.");
    setEdicao(null);
  };

  const desfazerPagamento = (cobranca) => {
    marcarComoNaoPago(cobranca.id);
    mostrarToast("sucesso", `Cobrança de ${cobranca.cliente} marcada como não paga.`);
  };

  return (
    <div className="cobrancas">
      <PageHeader
        sobretitulo="Gestão financeira"
        titulo="Cobranças"
        subtitulo="Cadastre vendas, acompanhe vencimentos e registre pagamentos."
      />

      <Tabs
        itens={ABAS}
        ativa={aba}
        onChange={setAba}
        rotulo="Visões de cobrança"
      />

      <div
        className="cobrancas__conteudo"
        role="tabpanel"
        id={`painel-${aba}`}
        aria-labelledby={`aba-${aba}`}
      >
        {aba === "registradas" ? (
          <ListaCobrancas
            cobrancas={cobrancas}
            onBaixarParcela={(cobranca) => baixarParcela(cobranca.id)}
            onBaixaTotal={setConfirmacao}
            onMarcarComoNaoPago={desfazerPagamento}
            onEditar={setEdicao}
          />
        ) : (
          <FormCobranca onCadastrada={() => setAba("registradas")} />
        )}
      </div>

      {confirmacao ? (
        <ConfirmacaoBaixaTotal
          cobranca={confirmacao}
          onCancelar={() => setConfirmacao(null)}
          onConfirmar={confirmarBaixaTotal}
        />
      ) : null}
      {edicao ? (
        <EditarCondicoesCobranca
          cobranca={edicao}
          onCancelar={() => setEdicao(null)}
          onSalvar={salvarEdicao}
        />
      ) : null}
    </div>
  );
}
