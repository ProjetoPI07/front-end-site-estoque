import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { MENSAGENS } from "../../utils/validacao";
import { TextField } from "../../components/ui/Fields";
import Button from "../../components/ui/Button";
import Icon from "../../components/ui/Icon";
import HelpButton from "../../components/layout/HelpButton";
import ZoomButton from "../../components/layout/ZoomButton";
import "./Login.css";
import CadastroFuncionario from "./CadastroFuncionario";

const chaveEmail = "construmoveis.emailLembrado";

export default function Login() {
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [identificador, setIdentificador] = useState(() => localStorage.getItem(chaveEmail) || "");
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(Boolean(identificador));
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState({ identificador: false, senha: false });

  const { entrar } = useAuth();
  const { mostrarToast } = useToast();
  const navegar = useNavigate();

  const enviar = async (evento) => {
    evento.preventDefault();

    if (enviando) return;
    setEnviando(true);
    try {
      if (await entrar(identificador, senha)) {
        if (lembrar) localStorage.setItem(chaveEmail, identificador.trim());
        else localStorage.removeItem(chaveEmail);
        navegar("/estoque", { replace: true });
        return;
      }
      setErros({ identificador: true, senha: true });
      mostrarToast("erro", MENSAGENS.loginInvalido);
    } catch (erro) {
      mostrarToast("erro", erro instanceof TypeError
        ? "Não foi possível conectar. Tente novamente..."
        : erro.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login">
      <aside className="login__esquerda">
        <div className="login__brilho" aria-hidden="true" />
        <div className="login__anel login__anel--1" aria-hidden="true" />
        <div className="login__anel login__anel--2" aria-hidden="true" />

        <div className="login__selo">
          <img src="/brand/logo-mark-white.png" alt="" />
        </div>

        <div className="login__texto">
          <p className="login__marca">Constru Móveis</p>
          <h1 className="login__titulo">
            Gestão que mantém
            <br />
            tudo em movimento.
          </h1>
          <p className="login__descricao">
            Controle seu estoque com clareza, agilidade e decisões mais
            inteligentes.
          </p>
        </div>

        <p className="login__copyright">© 2026 Constru Móveis</p>
      </aside>

      <section className="login__direita">
        <div className="login__marca-mobile">
          <span className="login__marca-icone">
            <img src="/brand/logo-mark-white.png" alt="" />
          </span>
          <span>Constru Móveis</span>
        </div>

        <div className="login__form">
          <p className="login__eyebrow">Bem-vindo de volta</p>
          <h2 className="login__titulo-form">Acesse sua conta</h2>
          <p className="login__subtitulo">
            Entre com suas credenciais para continuar.
          </p>

          <form onSubmit={enviar} noValidate>
            <div className="login__campos">
              <TextField
                label="E-mail"
                placeholder="seu@email.com"
                value={identificador}
                onChange={(valor) => {
                  setIdentificador(valor);
                  setErros((atuais) => ({ ...atuais, identificador: false }));
                }}
                erro={erros.identificador}
                autoComplete="username"
                inputMode="email"
              />

              <TextField
                label="Senha"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(valor) => {
                  setSenha(valor);
                  setErros((atuais) => ({ ...atuais, senha: false }));
                }}
                erro={erros.senha}
                revelavel
                autoComplete="current-password"
              />
            </div>

            <div className="login__linha">
              <label className="login__lembrar">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(evento) => setLembrar(evento.target.checked)}
                />
                <span className="login__caixa" aria-hidden="true">
                  <Icon name="check" size={12} strokeWidth={2.4} />
                </span>
                Lembrar meu e-mail
              </label>

              <a
                className="login__link"
                href="#recuperar"
                onClick={(evento) => evento.preventDefault()}
              >
                Esqueci minha senha
              </a>
            </div>

            <Button
              type="submit"
              disabled={enviando}
              icone="arrowRight"
              className="login__entrar"
            >
              {enviando ? "Entrando…" : "Entrar"}
            </Button>
          </form>
          <button type="button" className="login__link login__cadastrar" disabled={enviando}
            onClick={() => setCadastroAberto(true)}>Cadastrar</button>
          {cadastroAberto && <CadastroFuncionario onFechar={() => setCadastroAberto(false)}
            onSucesso={email => {
              setCadastroAberto(false);
              setIdentificador(email);
              setSenha("");
              setErros({ identificador: false, senha: false });
              mostrarToast("sucesso", "Funcionário cadastrado. Entre com sua senha.");
            }} />}
        </div>
      </section>

      <div style={{ position: "fixed", top: 16, right: 16, zIndex: 900 }}>
        <ZoomButton />
      </div>
      <HelpButton />
    </div>
  );
}
