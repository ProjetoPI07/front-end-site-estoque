import { useState } from "react";
import Modal from "../../components/ui/Modal";
import Button from "../../components/ui/Button";
import { TextField } from "../../components/ui/Fields";
import { cadastrarFuncionario } from "../../services/autenticacao";
import { cpfValido } from "../../utils/validacao";
import { formatarCpf } from "../../utils/mascaras";

const campos = [
  ["nome", "Nome", { maxLength: 100, autoComplete: "name" }],
  ["cpf", "CPF", { mask: formatarCpf, inputMode: "numeric" }],
  ["email", "E-mail", { type: "email", autoComplete: "email" }],
  ["telefone", "Telefone", { type: "tel", autoComplete: "tel" }],
  ["regiao", "Região", { placeholder: "Centro" }],
  ["cargo", "Cargo", { placeholder: "Vendedor" }],
  ["senha", "Senha", { revelavel: true, autoComplete: "new-password" }],
];

export default function CadastroFuncionario({ onFechar, onSucesso }) {
  const [dados, setDados] = useState({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;
    if (!cpfValido(dados.cpf)) return setErro("Informe um CPF válido.");
    const payload = Object.fromEntries(campos.map(([nome]) =>
      [nome, nome === "senha" ? dados[nome] : dados[nome].trim()]));
    if (Object.values(payload).some(valor => !valor.trim())) return setErro("Preencha todos os campos.");
    setEnviando(true);
    setErro("");
    try {
      await cadastrarFuncionario(payload);
      onSucesso(payload.email);
    } catch (e) {
      setErro(e instanceof TypeError ? "Não foi possível conectar. Tente novamente..." : e.message);
      setEnviando(false);
    }
  }
  return <Modal titulo="Cadastrar funcionário" onFechar={enviando ? undefined : onFechar}>
    <form className="cadastro-funcionario" onSubmit={enviar}>
      {campos.map(([nome, label, props]) => <TextField key={nome} label={label} required
        {...props} value={dados[nome] ?? ""} disabled={enviando}
        onChange={valor => { setDados(atual => ({ ...atual, [nome]: valor })); setErro(""); }} />)}
      {erro && <p role="alert">{erro}</p>}
      <Button type="submit" disabled={enviando}>{enviando ? "Cadastrando…" : "Cadastrar"}</Button>
    </form>
  </Modal>;
}
