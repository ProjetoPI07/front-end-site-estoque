const base = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");

function solicitar(caminho, opcoes) {
  return fetch(`${base}/funcionarios${caminho ? `/${caminho}` : ""}`, { credentials: "include", ...opcoes });
}

export async function cadastrarFuncionario(dados) {
  const resposta = await solicitar("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  if (resposta.status === 400) throw new Error("Confira os dados informados.");
  if (resposta.status === 409) throw new Error("Já existe um cadastro com esses dados.");
  if (!resposta.ok) throw new Error(`Não foi possível cadastrar o funcionário (HTTP ${resposta.status}).`);
}

export async function autenticar(email, senha) {
  const resposta = await solicitar("login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), senha }),
  });
  if ([401, 404].includes(resposta.status)) return null;
  if (resposta.status === 400) throw new Error("Confira o formato do e-mail e preencha a senha.");
  if (!resposta.ok) throw new Error(`A API recusou o login (HTTP ${resposta.status}).`);
  const { userId, token } = await resposta.json();
  const perfil = await solicitar(encodeURIComponent(userId), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!perfil.ok) throw new Error(`Login aceito, mas não foi possível carregar o perfil (HTTP ${perfil.status}).`);
  const { id, nome, cargo } = await perfil.json();
  return { id, nome, cargo };
}

export async function encerrarSessao() {
  const resposta = await solicitar("logout", { method: "POST" });
  if (!resposta.ok) throw new Error("Falha no logout");
}
