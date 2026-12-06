import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/ui/Card";
import Card from "../../components/ui/Card";
import { TextField, SelectField } from "../../components/ui/Fields";
import { IconButton } from "../../components/ui/Button";
import StatusPill from "../../components/ui/StatusPill";
import Icon from "../../components/ui/Icon";
import Modal from "../../components/ui/Modal";
import Button from "../../components/ui/Button";
import Tabs from "../../components/ui/Tabs";
import { useDados } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { apenasDigitos } from "../../utils/mascaras";
import {
  rotuloStatusPeca,
  statusPeca,
} from "../../utils/status";
import { formatarMoeda } from "../../utils/formatacao";
import { MENSAGENS } from "../../utils/validacao";
import "./Estoque.css";

const FILTROS = [
  { valor: "todos", rotulo: "Todos os status" },
  { valor: "estoque", rotulo: "Em estoque" },
  { valor: "baixo", rotulo: "Estoque baixo" },
  { valor: "critico", rotulo: "Crítico" },
];

const SECOES = [
  { id: "loja", rotulo: "Estoque da loja", icone: "box" },
  { id: "vendedores", rotulo: "Estoque vendedores", icone: "boxOpen" },
];

export default function Estoque() {
  const { pecas, estoquesVendedores, transferirParaVendedor } = useDados();
  const { mostrarToast } = useToast();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [detalhe, setDetalhe] = useState(null);
  const [secao, setSecao] = useState("loja");
  const [vendedor, setVendedor] = useState("João");
  const [pecaTransferencia, setPecaTransferencia] = useState("");
  const [quantidadeTransferencia, setQuantidadeTransferencia] = useState("1");
  const navegar = useNavigate();

  const pecasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const ordemStatus = { critico: 0, baixo: 1, estoque: 2 };

    return pecas
      .filter((peca) => {
        const combinaTexto =
          !termo ||
          peca.nome.toLowerCase().includes(termo) ||
          peca.codigo.toLowerCase().includes(termo);
        const combinaFiltro =
          filtro === "todos" ||
          statusPeca(peca.quantidade, peca.limiteEstoque) === filtro;
        return combinaTexto && combinaFiltro;
      })
      .sort((a, b) => {
        const statusA = ordemStatus[statusPeca(a.quantidade, a.limiteEstoque)];
        const statusB = ordemStatus[statusPeca(b.quantidade, b.limiteEstoque)];
        return statusA - statusB;
      });
  }, [pecas, busca, filtro]);

  const abrirEdicao = (peca) => {
    setDetalhe(null);
    navegar(`/pecas/editar?peca=${peca.id}`);
  };

  const transferir = (evento) => {
    evento.preventDefault();
    const quantidade = Number(quantidadeTransferencia);
    const resultado = transferirParaVendedor(
      vendedor,
      pecaTransferencia,
      quantidade,
    );

    if (!resultado.sucesso) {
      mostrarToast("erro", resultado.mensagem);
      return;
    }

    mostrarToast(
      "sucesso",
      `${quantidade} unidade(s) transferida(s) para ${vendedor}.`,
    );
    setPecaTransferencia("");
    setQuantidadeTransferencia("1");
  };

  const totalVendedor = Object.values(estoquesVendedores[vendedor] ?? {}).reduce(
    (total, quantidade) => total + quantidade,
    0,
  );

  return (
    <div className="estoque">
      <PageHeader
        sobretitulo="Visão geral"
        titulo="Estoque"
        subtitulo="Acompanhe e gerencie todas as peças do inventário."
      />

      <Tabs
        itens={SECOES}
        ativa={secao}
        onChange={setSecao}
        rotulo="Seções do estoque"
      />

      {secao === "loja" ? (
        <>
      <div className="estoque__toolbar">
        <TextField
          icone="search"
          placeholder="Buscar por nome ou código..."
          value={busca}
          onChange={setBusca}
          aria-label="Buscar por nome ou código"
          containerClassName="estoque__busca"
        />
        <SelectField
          value={filtro}
          onChange={setFiltro}
          opcoes={FILTROS}
          aria-label="Filtrar por status"
          containerClassName="estoque__filtro"
        />
      </div>

      <Card className="estoque__card">
        <div className="tabela" role="table" aria-label="Peças em estoque">
          <div className="tabela__cabecalho" role="row">
            <span role="columnheader">Peça</span>
            <span role="columnheader">Código</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Quantidade</span>
            <span role="columnheader">CONFIGURAR</span>
          </div>

          {pecasFiltradas.map((peca) => {
            const status = statusPeca(peca.quantidade, peca.limiteEstoque);

            return (
              <div className="tabela__linha" role="row" key={peca.id}>
                <div className="tabela__peca" role="cell">
                  <span className="tabela__icone" aria-hidden="true">
                    <Icon name="box" size={20} />
                  </span>
                  <button
                    type="button"
                    className="tabela__nome"
                    onClick={() => setDetalhe(peca)}
                  >
                    {peca.nome}
                  </button>
                </div>

                <span className="tabela__codigo" role="cell">
                  {peca.codigo}
                </span>

                <span role="cell">
                  <StatusPill tipo={status}>
                    {rotuloStatusPeca[status]}
                  </StatusPill>
                </span>

                <div className="tabela__quantidade" role="cell">
                  {peca.quantidade}
                </div>

                <span role="cell">
                  <IconButton
                    icone="settings"
                    rotulo={`Configurar ${peca.nome}`}
                    onClick={() => abrirEdicao(peca)}
                  />
                </span>
              </div>
            );
          })}

          {pecasFiltradas.length === 0 ? (
            <p className="tabela__vazio">{MENSAGENS.estoqueSemResultado}</p>
          ) : null}
        </div>

        <div className="tabela__rodape">
          <span aria-live="polite">
            Mostrando {pecasFiltradas.length} de {pecas.length} peças
          </span>
          <nav className="paginacao" aria-label="Paginação">
            <span className="paginacao__item paginacao__item--ativa">1</span>
            <span className="paginacao__item">2</span>
            <span className="paginacao__item">3</span>
            <span className="paginacao__reticencias">…</span>
            <span className="paginacao__item">26</span>
            <span className="paginacao__seta" aria-hidden="true">
              ›
            </span>
          </nav>
        </div>
      </Card>
        </>
      ) : (
        <section className="estoque-vendedores">
          <div className="estoque-vendedores__topo">
            <div>
              <h2>Estoque dos vendedores</h2>
              <p>Gerencie as peças disponíveis para cada vendedor.</p>
            </div>
            <SelectField
              label="Vendedor"
              value={vendedor}
              onChange={setVendedor}
              opcoes={["João", "Maria"]}
              containerClassName="estoque-vendedores__seletor"
            />
          </div>

          <Card className="estoque-vendedores__resumo">
            <span className="estoque-vendedores__resumo-icone" aria-hidden="true">
              <Icon name="boxOpen" size={22} />
            </span>
            <div>
              <span>Total com {vendedor}</span>
              <strong>{totalVendedor} unidades</strong>
            </div>
          </Card>

          <Card className="estoque-vendedores__transferencia">
            <div className="estoque-vendedores__secao-cabecalho">
              <h3>Adicionar peças ao vendedor</h3>
              <p>A quantidade será debitada do estoque da loja.</p>
            </div>
            <form onSubmit={transferir} className="estoque-vendedores__form">
              <SelectField
                label="Peça da loja"
                placeholder="Selecione uma peça"
                value={pecaTransferencia}
                onChange={setPecaTransferencia}
                opcoes={pecas.map((peca) => ({
                  valor: peca.id,
                  rotulo: `${peca.nome} — ${peca.quantidade} na loja`,
                }))}
              />
              <TextField
                label="Quantidade"
                value={quantidadeTransferencia}
                onChange={setQuantidadeTransferencia}
                mask={(valor) => apenasDigitos(valor).slice(0, 4)}
                inputMode="numeric"
              />
              <Button
                type="submit"
                variante="primaria"
                icone="plus"
                iconePosicao="esquerda"
              >
                Adicionar ao vendedor
              </Button>
            </form>
          </Card>

          <div className="estoque-vendedores__grade">
            {pecas.map((peca) => (
              <Card className="estoque-vendedores__peca" key={peca.id}>
                <span className="estoque-vendedores__peca-icone" aria-hidden="true">
                  <Icon name="box" size={20} />
                </span>
                <div className="estoque-vendedores__peca-dados">
                  <strong>{peca.nome}</strong>
                  <span>{peca.codigo}</span>
                </div>
                <b>{Number(estoquesVendedores[vendedor]?.[peca.codigo]) || 0} un.</b>
              </Card>
            ))}
            {pecas.length === 0 ? (
              <p className="estoque-vendedores__vazio">Nenhuma peça cadastrada.</p>
            ) : null}
          </div>
        </section>
      )}

      {detalhe ? (
        <Modal
          titulo="Detalhes da peça"
          subtitulo="Informações atualizadas do item selecionado."
          onFechar={() => setDetalhe(null)}
          largura="620px"
          acoes={
            <>
              <Button variante="secundaria" onClick={() => setDetalhe(null)}>
                Fechar
              </Button>
              <Button
                variante="primaria"
                icone="pencil"
                iconePosicao="esquerda"
                onClick={() => abrirEdicao(detalhe)}
              >
                Editar peça
              </Button>
            </>
          }
        >
          <div className="detalhe">
            <div className="detalhe__topo">
              <span className="detalhe__icone" aria-hidden="true">
                <Icon name="box" size={24} />
              </span>
              <div>
                <h3 className="detalhe__nome">{detalhe.nome}</h3>
                <p className="detalhe__codigo">{detalhe.codigo}</p>
              </div>
            </div>

            <p className="detalhe__descricao">{detalhe.descricao}</p>

            <dl className="detalhe__grade">
              <div>
                <dt>Categoria</dt>
                <dd>{detalhe.categoria}</dd>
              </div>
              <div>
                <dt>Quantidade atual</dt>
                <dd>{detalhe.quantidade}</dd>
              </div>
              <div>
                <dt>Limite de estoque</dt>
                <dd>{detalhe.limiteEstoque}</dd>
              </div>
              <div>
                <dt>Valor</dt>
                <dd>R$ {formatarMoeda(detalhe.valor)}</dd>
              </div>
            </dl>

            <div className="detalhe__status">
              <span>Situação</span>
              <StatusPill
                tipo={statusPeca(
                  detalhe.quantidade,
                  detalhe.limiteEstoque,
                )}
              >
                {
                  rotuloStatusPeca[
                    statusPeca(
                      detalhe.quantidade,
                      detalhe.limiteEstoque,
                    )
                  ]
                }
              </StatusPill>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
