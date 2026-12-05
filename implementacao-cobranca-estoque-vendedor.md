Guia de implementação — Estoque de vendedores e Cobranças
Este documento descreve somente as duas novas funcionalidades:

Estoque de vendedores
Cobranças
O objetivo é permitir que outra IA implemente essas funcionalidades em um front-end React já existente.

1. Premissas
Projeto React + TypeScript.
Aplicação já possui estoque da loja e lista de produtos.
Dados locais, sem backend ou API.
Estados devem permanecer disponíveis enquanto o usuário navega entre as telas.
Ao recarregar a aplicação, os dados podem voltar aos valores iniciais.
Preserve o design system e os componentes existentes.
Parte 1 — Estrutura compartilhada
2. Tipos principais
Crie tipos para vendedores, estoques e cobranças.

type SellerName = "João" | "Maria";

type Inventory = Record<string, number>;

type SellerInventories = Record<SellerName, Inventory>;

type ChargeItem = {
  code: string;
  name: string;
  quantity: number;
};

type Charge = {
  id: number;
  clientName: string;
  clientDocument: string;
  clientPhone: string;
  seller: SellerName;
  items: ChargeItem[];
  paymentMethod: "Cartão" | "Dinheiro" | "Pix";
  installments: number;
  paidInstallments: number;
  dueDate: string;
};
3. Estados globais
Os estoques e as cobranças não devem ficar dentro de componentes que são desmontados ao trocar de página.

Coloque os estados no componente principal da aplicação ou em um Context.

const createEmptyInventory = (products: Product[]): Inventory =>
  Object.fromEntries(products.map(product => [product.code, 0]));

const [storeInventory, setStoreInventory] = useState<Inventory>(() =>
  Object.fromEntries(products.map(product => [product.code, product.quantity]))
);

const [sellerInventories, setSellerInventories] = useState<SellerInventories>(() => ({
  João: createEmptyInventory(products),
  Maria: createEmptyInventory(products),
}));

const [charges, setCharges] = useState<Charge[]>([]);
Por que deixar esses estados no componente principal?
Transferências feitas na tela Estoque ficam disponíveis na tela Cobranças.
Vendas cadastradas conseguem descontar o estoque do vendedor correto.
Cobranças continuam visíveis ao navegar para outra tela e voltar.
Parte 2 — Estoque de vendedores
4. Estrutura da tela Estoque
Dentro da tela Estoque, crie duas abas:

Estoque da loja
Estoque vendedores
const [stockSection, setStockSection] = useState<"store" | "sellers">("store");
Exemplo de navegação:

<div role="tablist">
  <button
    type="button"
    role="tab"
    aria-selected={stockSection === "store"}
    onClick={() => setStockSection("store")}
  >
    Estoque da loja
  </button>

  <button
    type="button"
    role="tab"
    aria-selected={stockSection === "sellers"}
    onClick={() => setStockSection("sellers")}
  >
    Estoque vendedores
  </button>
</div>
A aba Estoque da loja deve continuar mostrando a tabela atual.

5. Vendedores iniciais
Use dois vendedores para o protótipo:

João
Maria
Cada vendedor começa com zero unidades de todas as peças.

Na aba Estoque vendedores, adicione um seletor:

<select
  value={selectedSeller}
  onChange={event => setSelectedSeller(event.target.value as SellerName)}
>
  <option>João</option>
  <option>Maria</option>
</select>
6. Visualização do estoque pessoal
Mostre todas as peças, mesmo quando a quantidade for zero.

Cada linha ou card deve conter:

Nome da peça
Código
Quantidade com o vendedor
{products.map(product => (
  <article key={product.code}>
    <strong>{product.name}</strong>
    <small>{product.code}</small>
    <b>{sellerInventories[selectedSeller][product.code]} un.</b>
  </article>
))}
Também mostre a soma total de peças do vendedor:

const sellerTotal = Object.values(sellerInventories[selectedSeller])
  .reduce((total, quantity) => total + quantity, 0);
7. Formulário de transferência
O formulário deve possuir:

Vendedor
Peça da loja
Quantidade
Botão Adicionar ao vendedor
O seletor de peças deve informar a quantidade existente na loja.

<option value={product.code}>
  {product.name} — {storeInventory[product.code]} na loja
</option>
8. Regra de transferência
Adicionar uma peça ao vendedor significa retirar a mesma quantidade da loja.

Validações
Peça obrigatória.
Quantidade inteira.
Quantidade maior que zero.
Quantidade menor ou igual ao estoque da loja.
Função sugerida
function transferToSeller(
  seller: SellerName,
  productCode: string,
  quantity: number,
) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Informe uma quantidade válida.");
  }

  const available = storeInventory[productCode];

  if (quantity > available) {
    throw new Error(`A loja possui somente ${available} unidades.`);
  }

  setStoreInventory(current => ({
    ...current,
    [productCode]: current[productCode] - quantity,
  }));

  setSellerInventories(current => ({
    ...current,
    [seller]: {
      ...current[seller],
      [productCode]: current[seller][productCode] + quantity,
    },
  }));
}
Resultado esperado
Antes:

Loja: 10 unidades
João: 0 unidades
Transferência de 3 unidades para João:

Loja: 7 unidades
João: 3 unidades
9. Feedback da transferência
Em caso de sucesso:

3 unidade(s) transferida(s) para João.
Em caso de quantidade superior:

A loja possui somente 2 unidades de Rolamento 6203.
Use o padrão de pop-up de sucesso e erro já existente no projeto.

Parte 3 — Tela Cobranças
10. Entrada na sidebar
Adicionar uma nova opção:

{ id: "billing", label: "Cobranças", icon: "credit-card" }
Adicionar billing ao tipo de telas ou rotas.

type View = "stock" | "create" | "edit" | "billing" | "dashboard";
11. Abas da tela Cobranças
Criar duas abas:

Cobranças registradas
Cadastrar cobrança
A aba inicial deve ser Cobranças registradas.

const [activeSection, setActiveSection] =
  useState<"registered" | "create">("registered");
Após cadastrar uma cobrança, voltar automaticamente para o histórico.

12. Formulário de cobrança
Dados do cliente
Nome do comprador
CPF ou CNPJ
Telefone
Vendedor
Vendedores
João
Maria
O vendedor é obrigatório.

Ao trocar o vendedor:

limpar as peças selecionadas;
limpar a peça atual;
atualizar as quantidades disponíveis.
function changeSeller(seller: SellerName) {
  setSelectedSeller(seller);
  setSelectedItems([]);
  setSelectedProduct("");
  setItemError("");
}
13. Seleção das peças da venda
A disponibilidade deve vir do estoque pessoal do vendedor.

const availableQuantity = selectedSeller && selectedProduct
  ? sellerInventories[selectedSeller][selectedProduct]
  : 0;
O seletor deve mostrar:

Rolamento 6203 — 4 com João
Não use o estoque da loja para validar a cobrança.

14. Adição de peças
Permitir várias peças na mesma cobrança.

Se a peça ainda não estiver na lista:

setSelectedItems(current => [
  ...current,
  { code, name, quantity },
]);
Se a peça já estiver na lista, somar a nova quantidade:

setSelectedItems(current =>
  current.map(item =>
    item.code === code
      ? { ...item, quantity: item.quantity + quantity }
      : item
  )
);
A soma nunca pode ultrapassar o estoque pessoal do vendedor.

const alreadySelected = selectedItems
  .find(item => item.code === code)?.quantity ?? 0;

if (alreadySelected + quantity > sellerInventories[seller][code]) {
  throw new Error("Quantidade indisponível no estoque do vendedor.");
}
15. Destaque visual ao adicionar peças
Ao adicionar uma peça nova ou aumentar a quantidade de uma existente:

fundo verde-claro;
borda verde;
halo suave;
animação curta de escala;
mensagem de confirmação.
Mensagens:

Rolamento 6203 adicionada à cobrança.
ou:

Rolamento 6203: quantidade atualizada para 5 unidades.
O destaque pode desaparecer após aproximadamente 2,4 segundos.

useEffect(() => {
  if (!highlightedItem) return;

  const timer = window.setTimeout(() => {
    setHighlightedItem(null);
    setItemFeedback("");
  }, 2400);

  return () => window.clearTimeout(timer);
}, [highlightedItem]);
16. Condições de pagamento
Campos:

Forma de venda
Quantidade de parcelas
Data limite
Formas:

Cartão
Dinheiro
Pix
Parcelas:

De 1x até 12x.
Regra do Pix
Pix deve permitir somente pagamento à vista.

Ao selecionar Pix:

setPaymentMethod("Pix");
setInstallments("1");
Desabilitar o campo de parcelas:

<select disabled={paymentMethod === "Pix"}>
Exibir:

Pix permite somente pagamento à vista.
A mesma regra deve ser aplicada na edição da cobrança.

17. Cadastro e baixa no estoque
Antes de cadastrar, valide novamente todas as peças.

const insufficientItem = selectedItems.find(
  item => item.quantity > sellerInventories[selectedSeller][item.code]
);
Se houver quantidade insuficiente, bloquear o cadastro.

Após criar a cobrança, descontar as peças do vendedor:

setSellerInventories(current => {
  const updatedStock = { ...current[selectedSeller] };

  selectedItems.forEach(item => {
    updatedStock[item.code] -= item.quantity;
  });

  return {
    ...current,
    [selectedSeller]: updatedStock,
  };
});
Importante:

Não descontar novamente do estoque da loja.
A loja já foi debitada no momento da transferência para o vendedor.
18. Estrutura de um card de cobrança
Mostrar:

Cliente
Documento
Telefone
Vendedor
Peças e quantidades
Forma de pagamento
Vencimento
Parcelas pagas
Total de parcelas
Barra de progresso
Estado atual
19. Estados e cores dos cards
Pago
Verde
Condição:

paidInstallments >= installments
Vencido
Vermelho
Condição:

deadline < now
Próximo do vencimento
Amarelo
Condição:

0 a 7 dias para vencer
Em aberto
Branco com destaque azul
Cobranças pagas devem continuar visíveis como histórico.

20. Atualização automática do vencimento
Atualize o horário interno periodicamente.

const [now, setNow] = useState(Date.now());

useEffect(() => {
  const timer = window.setInterval(() => {
    setNow(Date.now());
  }, 60_000);

  return () => window.clearInterval(timer);
}, []);
Parte 4 — Ações das cobranças
21. Registrar parcela paga
Exibir somente quando:

a cobrança ainda não estiver totalmente paga;
possuir mais de uma parcela.
Texto:

Registrar parcela paga
Adicionar ícone circular de remoção ou baixa.

function registerPaidInstallment(id: number) {
  setCharges(current =>
    current.map(charge =>
      charge.id === id
        ? {
            ...charge,
            paidInstallments: Math.min(
              charge.installments,
              charge.paidInstallments + 1,
            ),
          }
        : charge
    )
  );
}
22. Marcar como pago
Texto:

Marcar como pago
Adicionar ícone de confirmação.

Antes de concluir, abrir modal.

Modal
Título:

Confirmar pagamento total?
Texto:

A cobrança de NOME_DO_CLIENTE será marcada como totalmente paga e permanecerá disponível no histórico.
Botões:

Cancelar
Confirmar como pago
Ao confirmar:

paidInstallments = installments
23. Marcar como não pago
Disponibilizar quando houver pelo menos uma parcela paga.

Texto:

Marcar como não pago
Adicionar ícone de alerta.

Ao acionar:

paidInstallments = 0
Exibir confirmação visual.

24. Editar cobrança
Adicionar botão:

Editar cobrança
Permitir alterar:

Forma de venda
Quantidade de parcelas
Data limite
Regras
Não permitir total menor que as parcelas já pagas.
Se selecionar Pix, definir 1x.
Se existirem mais parcelas pagas do que o novo total, bloquear a edição.
Para converter uma cobrança com várias parcelas pagas em Pix, primeiro marcar como não pago.
Parte 5 — Ordem recomendada de implementação
25. Passo a passo
Passo 1
Criar os tipos:

SellerName
SellerInventories
ChargeItem
Charge
Passo 2
Mover para o componente principal:

Estoque da loja
Estoques dos vendedores
Cobranças
Passo 3
Criar as abas dentro da tela Estoque.

Passo 4
Criar a visualização dos estoques de João e Maria.

Passo 5
Implementar a transferência loja → vendedor.

Passo 6
Adicionar Cobranças à sidebar.

Passo 7
Criar as abas Registradas e Cadastrar.

Passo 8
Criar o formulário com cliente, vendedor, peças e pagamento.

Passo 9
Validar peças usando o estoque pessoal do vendedor.

Passo 10
Ao cadastrar, debitar o estoque pessoal.

Passo 11
Criar os cards e as cores por vencimento.

Passo 12
Implementar as ações de pagamento.

Passo 13
Implementar o modal de edição.

Passo 14
Aplicar responsividade e feedback visual.

Parte 6 — Cenários de teste
26. Transferência válida
Estado inicial:

Loja: 10
João: 0
Transferir 4.

Resultado:

Loja: 6
João: 4
27. Transferência inválida
Estado:

Loja: 2
Tentar transferir 3.

Resultado:

Operação bloqueada.
Estoques inalterados.
Mensagem de erro.
28. Venda válida
Estado:

João possui 5 Rolamentos
Cadastrar venda de 2.

Resultado:

João passa a possuir 3 Rolamentos
Loja não é alterada
Cobrança aparece no histórico
29. Venda inválida
Estado:

Maria possui 1 Filtro
Tentar vender 2.

Resultado:

Cadastro bloqueado.
Estoque da Maria permanece 1.
Nenhuma cobrança criada.
30. Pix
Selecionar Pix.

Resultado:

Parcelas mudam para 1x.
Campo de parcelas fica desabilitado.
31. Pagamento parcelado
Cobrança com 3 parcelas.

Após registrar uma parcela:

1 de 3
Após três registros:

3 de 3
Status Pago
Card verde
32. Critérios de aceite
Existem abas Estoque da loja e Estoque vendedores.
João e Maria possuem estoques independentes.
Transferência debita a loja e credita o vendedor.
Não é possível transferir acima do estoque da loja.
Cobrança exige vendedor.
Peças da cobrança usam o estoque pessoal.
Venda debita somente o vendedor.
Loja não é debitada novamente na venda.
Pix permite somente 1x.
Cards mudam de cor conforme vencimento.
Cobranças pagas permanecem no histórico.
É possível registrar parcela paga.
Pagamento total exige confirmação.
É possível marcar a cobrança como não paga.
É possível editar condições da cobrança.
Tudo funciona sem backend.