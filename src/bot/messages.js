const VENDEDORA = process.env.VENDEDORA_NOME || 'Fatima';
const PIX_CHAVE = process.env.PIX_CHAVE || 'fatima@email.com';
const FONE_CONTATO = process.env.FONE_CONTATO || '(11) 97781-5901';

const msg = {
  menuPrincipal: () =>
    `Olá! Bem-vindo ao Cantinho Árabe da ${VENDEDORA} 🥙\n\nEscolha uma opção:\n1 - Ver cardápio\n2 - Fazer pedido\n3 - Ver meu pedido\n4 - Cancelar pedido\n5 - Falar com atendente\n6 - Ligar para nós\n\nDigite o número da opção.`,

  cardapio: (produtos) => {
    const linhas = produtos.map((p, i) => {
      const status = p.disponivel && p.quantidade_estoque > 0 ? '✅' : '❌ ESGOTADO';
      return `${i + 1} - ${p.nome} - R$ ${p.preco.toFixed(2)} ${status}`;
    });
    return `📋 Cardápio:\n\n${linhas.join('\n')}\n\nPara fazer um pedido, volte ao menu e escolha a opção 2.\nDigite 0 para voltar ao menu principal.`;
  },

  pedirNome: () =>
    `Para fazer seu pedido, primeiro me diga seu nome:`,

  pedirNomeConsulta: () =>
    `Qual é o seu nome para localizar seu pedido?`,

  pedirNomeCancelamento: () =>
    `Qual é o seu nome para localizar o pedido que deseja cancelar?`,

  saudacaoCliente: (nome, produtos) => {
    const linhas = produtos
      .filter(p => p.disponivel && p.quantidade_estoque > 0)
      .map((p) => `${p.id} - ${p.nome} - R$ ${p.preco.toFixed(2)}`);
    return `Olá, ${nome}! 😊\n\nQual item você quer pedir? Digite o número:\n\n${linhas.join('\n')}`;
  },

  pedirQuantidade: (nomeProduto) =>
    `Quantas unidades de *${nomeProduto}* você quer?`,

  adicionarMais: () =>
    `Quer adicionar mais algum item?\n1 - Sim\n2 - Não, finalizar pedido`,

  resumoPedido: (itens, total) => {
    const linhas = itens.map(i =>
      `${i.quantidade}x ${i.nome} - R$ ${(i.preco_unitario * i.quantidade).toFixed(2)}`
    );
    return `✅ Resumo do seu pedido:\n\n${linhas.join('\n')}\n\nTotal: R$ ${total.toFixed(2)}\n\nPagamento via PIX (${PIX_CHAVE}), dinheiro ou cartão.\n\nConfirmar pedido?\n1 - Sim, confirmar\n2 - Cancelar`;
  },

  pedidoConfirmado: (numeroPedido) =>
    `Pedido confirmado! 🎉\n\nSeu número de pedido é #${String(numeroPedido).padStart(4, '0')}. A ${VENDEDORA} já foi avisada e vai separar tudo pra você.\n\n⏱️ Tempo estimado de preparo: *30 a 40 minutos*.\n\nAté a feira! 👋`,

  pedidoPronto: (nome, numeroPedido) =>
    `🎉 Boa notícia, ${nome}! Seu pedido #${String(numeroPedido).padStart(4, '0')} está *pronto*!\n\nPode vir retirar quando quiser. 😊`,

  pedidoCancelado: (numeroPedido) =>
    `Pedido #${String(numeroPedido).padStart(4, '0')} cancelado. ✅\n\nSe quiser fazer um novo pedido, escolha a opção 2 no menu.\nDigite 0 para voltar ao menu.`,

  pedidoNaoEncontrado: () =>
    `Não encontrei nenhum pedido com esse nome. Verifique se o nome está correto ou faça um novo pedido pela opção 2.`,

  pedidoAtivoNaoEncontrado: () =>
    `Não encontrei nenhum pedido ativo com esse nome. Digite 0 para voltar ao menu.`,

  exibirPedido: (pedido) => {
    const linhas = pedido.itens.map(i => `- ${i.quantidade}x ${i.produto_nome}`);
    const num = String(pedido.id).padStart(4, '0');
    return `Seu pedido mais recente:\n\nPedido #${num}\nStatus: ${pedido.status}\n${linhas.join('\n')}\nTotal: R$ ${pedido.total.toFixed(2)}\n\nDigite 0 para voltar ao menu.`;
  },

  confirmarCancelamento: (pedido) => {
    const linhas = pedido.itens.map(i => `- ${i.quantidade}x ${i.produto_nome}`);
    const num = String(pedido.id).padStart(4, '0');
    return `Encontrei seu pedido:\n\nPedido #${num}\n${linhas.join('\n')}\nTotal: R$ ${pedido.total.toFixed(2)}\n\nConfirmar cancelamento?\n1 - Sim, cancelar\n2 - Não, manter pedido`;
  },

  itemEsgotado: () =>
    `Desculpe, esse item está esgotado no momento. 😕\nEscolha outro item ou digite 0 para voltar ao menu.`,

  opcaoInvalida: () =>
    `Não entendi essa opção. Por favor, digite o número correspondente à sua escolha.`,

  estoqueBaixo: (nomeProduto, qtd) =>
    `⚠️  Atenção: apenas ${qtd} unidade(s) disponíveis de ${nomeProduto}. Pedido ajustado para ${qtd}.`,

  // ─── Atendente humano ─────────────────────────────────────────────────────
  atendentePausado: () =>
    `👩‍💼 Vou te conectar com a ${VENDEDORA} agora!\n\nAguarde um momento, ela já vai te atender. 😊`,

  atendenteVoltou: () =>
    `✅ Obrigado pelo contato!\n\nO atendimento automático foi reativado. Digite 0 para voltar ao menu principal.`,

  notificacaoAtendente: (telefone) =>
    `👤 Cliente solicitou atendimento humano!\n\nTelefone: ${telefone}\n\nResponda diretamente para ele no WhatsApp. Quando terminar, envie a mensagem:\n*Obrigado pelo contato!*\n\n(Isso reativa o bot automaticamente)`,

  // ─── Ligação ──────────────────────────────────────────────────────────────
  infoLigacao: () =>
    `📞 Para falar conosco por ligação:\n\n*${FONE_CONTATO}*\n\nHorário de atendimento:\nSeg a Sex: 9h às 18h\nSáb: 9h às 14h\n\nDigite 0 para voltar ao menu.`,

  // ─── Notificações para a vendedora ───────────────────────────────────────
  notificacaoVendedora: (nome, numeroPedido, itens, total) => {
    const linhas = itens.map(i => `- ${i.quantidade}x ${i.nome}`);
    const num = String(numeroPedido).padStart(4, '0');
    return `🔔 Novo pedido recebido!\n\nCliente: ${nome}\nPedido #${num}:\n${linhas.join('\n')}\nTotal: R$ ${total.toFixed(2)}\n\nQuando pronto, envie: *${nome} pronto*`;
  },
};

module.exports = msg;
