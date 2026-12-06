/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  seedCobrancas,
  seedPecas,
} from "../data/seed";
import { autenticar, encerrarSessao } from "../services/autenticacao";

const AuthContext = createContext(null);

const USUARIO_PREVIEW = {
  id: "preview-local",
  nome: "Usuário de demonstração",
  cargo: "Pré-visualização local",
};

function deveAtivarPreview() {
  return (
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("preview") === "1"
  );
}

export function AuthProvider({ children }) {
  const [modoPreview, setModoPreview] = useState(deveAtivarPreview);
  const [usuario, setUsuario] = useState(() =>
    deveAtivarPreview() ? USUARIO_PREVIEW : null,
  );

  const entrar = useCallback(async (email, senha) => {
    const perfil = await autenticar(email, senha);
    if (!perfil) return false;
    setModoPreview(false);
    setUsuario(perfil);
    return true;
  }, []);

  const sair = useCallback(async () => {
    if (!modoPreview) await encerrarSessao();
    setModoPreview(false);
    setUsuario(null);
  }, [modoPreview]);

  const valor = useMemo(
    () => ({ usuario, entrar, sair }),
    [usuario, entrar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return contexto;
}

const DadosContext = createContext(null);

function hojeIso() {
  return new Date().toLocaleDateString("sv-SE");
}

function registrarBaixa(cobranca, parcelas) {
  if (!parcelas || cobranca.parcelasPagas >= cobranca.parcelas) return cobranca;
  return {
    ...cobranca,
    parcelasPagas: cobranca.parcelasPagas + parcelas,
    pagamentos: [...cobranca.pagamentos, { data: hojeIso(), parcelas }],
  };
}

function proximoId(itens) {
  return itens.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;
}

export function DadosProvider({ children }) {
  const [pecas, setPecas] = useState(seedPecas);
  const [cobrancas, setCobrancas] = useState(seedCobrancas);
  const [estoquesVendedores, setEstoquesVendedores] = useState(() => ({
    João: Object.fromEntries(seedPecas.map((peca) => [peca.codigo, 0])),
    Maria: Object.fromEntries(seedPecas.map((peca) => [peca.codigo, 0])),
  }));

  const cadastrarPeca = useCallback((dados) => {
    setPecas((atuais) => {
      const peca = {
        ...dados,
        id: proximoId(atuais),
        valor: Number(dados.valor) || 0,
        quantidade: Number(dados.quantidade) || 0,
        limiteEstoque: Number(dados.limiteEstoque) || 0,
      };
      return [...atuais, peca];
    });
  }, []);

  const editarPeca = useCallback((id, dados) => {
    setPecas((atuais) =>
      atuais.map((peca) =>
        peca.id === id
          ? {
              ...peca,
              ...dados,
              valor: Number(dados.valor) || 0,
              quantidade: Number(dados.quantidade) || 0,
              limiteEstoque: Number(dados.limiteEstoque) || 0,
            }
          : peca,
      ),
    );
  }, []);

  const ajustarQuantidade = useCallback((id, quantidade) => {
    setPecas((atuais) =>
      atuais.map((peca) =>
        peca.id === id ? { ...peca, quantidade: Math.max(0, quantidade) } : peca,
      ),
    );
  }, []);

  const cadastrarCobranca = useCallback((dados) => {
    const vendedor = dados.vendedor;
    if (!Array.isArray(dados.itens) || dados.itens.length === 0) {
      return {
        sucesso: false,
        mensagem: "Adicione ao menos uma peça à cobrança.",
      };
    }
    if (vendedor !== "João" && vendedor !== "Maria") {
      return { sucesso: false, mensagem: "Selecione um vendedor." };
    }

    const estoqueVendedor = estoquesVendedores[vendedor];
    const quantidadesPorCodigo = new Map();
    for (const item of dados.itens) {
      const peca = pecas.find((atual) => atual.id === item.pecaId);
      const disponivel = peca ? Number(estoqueVendedor[peca.codigo]) || 0 : 0;
      if (!peca || !Number.isInteger(item.quantidade) || item.quantidade <= 0) {
        return {
          sucesso: false,
          mensagem: "Uma das peças da cobrança não é válida.",
        };
      }
      const quantidadeTotal =
        (quantidadesPorCodigo.get(peca.codigo) ?? 0) + item.quantidade;
      quantidadesPorCodigo.set(peca.codigo, quantidadeTotal);
      if (quantidadeTotal > disponivel) {
        return {
          sucesso: false,
          mensagem: `Estoque insuficiente de ${peca.nome}. Disponível: ${disponivel}.`,
        };
      }
    }

    setEstoquesVendedores((atuais) => {
      const estoqueAtualizado = { ...atuais[vendedor] };
      dados.itens.forEach((item) => {
        const peca = pecas.find((atual) => atual.id === item.pecaId);
        estoqueAtualizado[peca.codigo] -= item.quantidade;
      });
      return { ...atuais, [vendedor]: estoqueAtualizado };
    });
    setCobrancas((atuais) => [
      ...atuais,
      {
        ...dados,
        id: proximoId(atuais),
        dataVenda: hojeIso(),
        pagamentos: [],
        parcelasPagas: 0,
      },
    ]);
    return { sucesso: true };
  }, [estoquesVendedores, pecas]);

  const transferirParaVendedor = useCallback(
    (vendedor, pecaId, quantidade) => {
      const peca = pecas.find((atual) => atual.id === Number(pecaId));
      if (!peca) {
        return { sucesso: false, mensagem: "Selecione uma peça válida." };
      }
      if (!Number.isInteger(quantidade) || quantidade <= 0) {
        return {
          sucesso: false,
          mensagem: "Informe uma quantidade inteira maior que zero.",
        };
      }
      if (vendedor !== "João" && vendedor !== "Maria") {
        return { sucesso: false, mensagem: "Selecione um vendedor válido." };
      }
      if (quantidade > peca.quantidade) {
        return {
          sucesso: false,
          mensagem: `A loja possui somente ${peca.quantidade} unidades de ${peca.nome}.`,
        };
      }

      setPecas((atuais) =>
        atuais.map((atual) =>
          atual.id === peca.id
            ? { ...atual, quantidade: atual.quantidade - quantidade }
            : atual,
        ),
      );
      setEstoquesVendedores((atuais) => ({
        ...atuais,
        [vendedor]: {
          ...atuais[vendedor],
          [peca.codigo]:
            (Number(atuais[vendedor][peca.codigo]) || 0) + quantidade,
        },
      }));
      return { sucesso: true };
    },
    [pecas],
  );

  const baixarParcela = useCallback((id) => {
    setCobrancas((atuais) =>
      atuais.map((cobranca) =>
        cobranca.id === id
          ? registrarBaixa(cobranca, 1)
          : cobranca,
      ),
    );
  }, []);

  const baixarTotal = useCallback((id) => {
    setCobrancas((atuais) =>
      atuais.map((cobranca) =>
        cobranca.id === id
          ? registrarBaixa(cobranca, cobranca.parcelas - cobranca.parcelasPagas)
          : cobranca,
      ),
    );
  }, []);

  const marcarComoNaoPago = useCallback((id) => {
    setCobrancas((atuais) =>
      atuais.map((cobranca) =>
        cobranca.id === id
          ? {
              ...cobranca,
              parcelasPagas: 0,
            }
          : cobranca,
      ),
    );
  }, []);

  const editarCobranca = useCallback((id, dados) => {
    setCobrancas((atuais) =>
      atuais.map((cobranca) =>
        cobranca.id === id ? { ...cobranca, ...dados } : cobranca,
      ),
    );
  }, []);

  const valor = useMemo(
    () => ({
      pecas,
      cobrancas,
      estoquesVendedores,
      cadastrarPeca,
      editarPeca,
      ajustarQuantidade,
      cadastrarCobranca,
      transferirParaVendedor,
      baixarParcela,
      baixarTotal,
      marcarComoNaoPago,
      editarCobranca,
    }),
    [
      pecas,
      cobrancas,
      estoquesVendedores,
      cadastrarPeca,
      editarPeca,
      ajustarQuantidade,
      cadastrarCobranca,
      transferirParaVendedor,
      baixarParcela,
      baixarTotal,
      marcarComoNaoPago,
      editarCobranca,
    ],
  );

  return (
    <DadosContext.Provider value={valor}>{children}</DadosContext.Provider>
  );
}

export function useDados() {
  const contexto = useContext(DadosContext);
  if (!contexto) {
    throw new Error("useDados deve ser usado dentro de DadosProvider");
  }
  return contexto;
}
