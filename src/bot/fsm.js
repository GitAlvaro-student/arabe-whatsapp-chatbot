/**
 * fsm.js — Máquina de estados do chatbot
 *
 * Estados possíveis:
 *   menu               → exibe menu principal
 *   aguardando_nome    → esperando nome para novo pedido
 *   escolhendo_item    → exibe cardápio, aguarda número do produto
 *   aguardando_qtd     → aguarda quantidade do item selecionado
 *   adicionando_mais   → pergunta se quer mais itens
 *   confirmando        → exibe resumo, aguarda confirmação
 *   consultando_nome   → aguarda nome para consultar pedido
 *   cancelando_nome    → aguarda nome para cancelar pedido
 *   confirmando_cancel → aguarda confirmação do cancelamento
 *   atendente          → bot pausado, Fatima atende manualmente
 */

const queries = require('../db/queries');
const msg = require('./messages');

// Frase exata que a Fatima envia para reativar o bot
const FRASE_REATIVAR = 'Obrigado pelo contato!';

async function processarMensagem(telefone, texto) {
  const input = texto.trim();
  const sessao = queries.getSessao(telefone);
  const { estado, dados_temp } = sessao;

  // ─── Estado: atendente (bot pausado) ─────────────────────────────────────
  // Quando a Fatima envia "Obrigado pelo contato!" o bot reativa
  if (estado === 'atendente') {
    if (input === FRASE_REATIVAR) {
      queries.resetSessao(telefone);
      return { resposta: msg.atendenteVoltou(), notificacao: null };
    }
    // Bot pausado — ignora qualquer outra mensagem do cliente silenciosamente
    return { resposta: null, notificacao: null };
  }

  // Comando global: "0" volta ao menu em qualquer estado
  if (input === '0' && estado !== 'menu') {
    queries.resetSessao(telefone);
    return { resposta: msg.menuPrincipal(), notificacao: null };
  }

  // ─── Estado: menu ────────────────────────────────────────────────────────
  if (estado === 'menu') {
    switch (input) {
      case '1': {
        const produtos = queries.getProdutos();
        queries.setSessao(telefone, 'menu', {});
        return { resposta: msg.cardapio(produtos), notificacao: null };
      }
      case '2': {
        queries.setSessao(telefone, 'aguardando_nome', {});
        return { resposta: msg.pedirNome(), notificacao: null };
      }
      case '3': {
        queries.setSessao(telefone, 'consultando_nome', {});
        return { resposta: msg.pedirNomeConsulta(), notificacao: null };
      }
      case '4': {
        queries.setSessao(telefone, 'cancelando_nome', {});
        return { resposta: msg.pedirNomeCancelamento(), notificacao: null };
      }
      case '5': {
        // Falar com atendente — pausa o bot
        queries.setSessao(telefone, 'atendente', {});
        const notificacao = msg.notificacaoAtendente(telefone);
        return { resposta: msg.atendentePausado(), notificacao };
      }
      case '6': {
        // Ligar — passa o número de contato
        queries.setSessao(telefone, 'menu', {});
        return { resposta: msg.infoLigacao(), notificacao: null };
      }
      default: {
        queries.setSessao(telefone, 'menu', {});
        return { resposta: msg.menuPrincipal(), notificacao: null };
      }
    }
  }

  // ─── Estado: aguardando_nome ─────────────────────────────────────────────
  if (estado === 'aguardando_nome') {
    if (!input || input.length < 2) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }
    const nome = input;
    queries.setSessao(telefone, 'escolhendo_item', { nome, itens: [] });
    return { resposta: msg.saudacaoCliente(nome, queries.getProdutos()), notificacao: null };
  }

  // ─── Estado: escolhendo_item ─────────────────────────────────────────────
  if (estado === 'escolhendo_item') {
    const produtoId = parseInt(input, 10);
    if (isNaN(produtoId)) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }
    const produto = queries.getProdutoById(produtoId);
    if (!produto) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }
    if (!produto.disponivel || produto.quantidade_estoque <= 0) {
      return { resposta: msg.itemEsgotado(), notificacao: null };
    }
    queries.setSessao(telefone, 'aguardando_qtd', {
      ...dados_temp,
      produto_atual: { id: produto.id, nome: produto.nome, preco: produto.preco, estoque: produto.quantidade_estoque }
    });
    return { resposta: msg.pedirQuantidade(produto.nome), notificacao: null };
  }

  // ─── Estado: aguardando_qtd ──────────────────────────────────────────────
  if (estado === 'aguardando_qtd') {
    let qtd = parseInt(input, 10);
    if (isNaN(qtd) || qtd <= 0) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }

    const { produto_atual, nome, itens = [] } = dados_temp;
    let avisoEstoque = null;

    if (qtd > produto_atual.estoque) {
      avisoEstoque = msg.estoqueBaixo(produto_atual.nome, produto_atual.estoque);
      qtd = produto_atual.estoque;
    }

    const existente = itens.findIndex(i => i.produto_id === produto_atual.id);
    if (existente >= 0) {
      itens[existente].quantidade += qtd;
    } else {
      itens.push({
        produto_id: produto_atual.id,
        nome: produto_atual.nome,
        quantidade: qtd,
        preco_unitario: produto_atual.preco
      });
    }

    queries.setSessao(telefone, 'adicionando_mais', { nome, itens });

    const respostas = avisoEstoque
      ? `${avisoEstoque}\n\n${msg.adicionarMais()}`
      : msg.adicionarMais();

    return { resposta: respostas, notificacao: null };
  }

  // ─── Estado: adicionando_mais ────────────────────────────────────────────
  if (estado === 'adicionando_mais') {
    if (input === '1') {
      queries.setSessao(telefone, 'escolhendo_item', dados_temp);
      return { resposta: msg.saudacaoCliente(dados_temp.nome, queries.getProdutos()), notificacao: null };
    }
    if (input === '2') {
      const { nome, itens } = dados_temp;
      const total = itens.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);
      queries.setSessao(telefone, 'confirmando', dados_temp);
      return { resposta: msg.resumoPedido(itens, total), notificacao: null };
    }
    return { resposta: msg.opcaoInvalida(), notificacao: null };
  }

  // ─── Estado: confirmando ─────────────────────────────────────────────────
  if (estado === 'confirmando') {
    if (input === '1') {
      const { nome, itens } = dados_temp;
      const cliente = queries.upsertCliente(nome, telefone);
      const { id: pedidoId, total } = queries.criarPedido(cliente.id, itens);
      queries.resetSessao(telefone);
      const notificacao = msg.notificacaoVendedora(nome, pedidoId, itens, total);
      return { resposta: msg.pedidoConfirmado(pedidoId), notificacao };
    }
    if (input === '2') {
      queries.resetSessao(telefone);
      return { resposta: msg.menuPrincipal(), notificacao: null };
    }
    return { resposta: msg.opcaoInvalida(), notificacao: null };
  }

  // ─── Estado: consultando_nome ────────────────────────────────────────────
  if (estado === 'consultando_nome') {
    if (!input || input.length < 2) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }
    const pedido = queries.getPedidoAtivoPorNome(input);
    queries.resetSessao(telefone);
    if (!pedido) {
      return { resposta: msg.pedidoNaoEncontrado(), notificacao: null };
    }
    return { resposta: msg.exibirPedido(pedido), notificacao: null };
  }

  // ─── Estado: cancelando_nome ─────────────────────────────────────────────
  if (estado === 'cancelando_nome') {
    if (!input || input.length < 2) {
      return { resposta: msg.opcaoInvalida(), notificacao: null };
    }
    const pedido = queries.getPedidoAtivoPorNome(input);
    if (!pedido) {
      queries.resetSessao(telefone);
      return { resposta: msg.pedidoAtivoNaoEncontrado(), notificacao: null };
    }
    queries.setSessao(telefone, 'confirmando_cancel', { pedido_id: pedido.id, pedido });
    return { resposta: msg.confirmarCancelamento(pedido), notificacao: null };
  }

  // ─── Estado: confirmando_cancel ──────────────────────────────────────────
  if (estado === 'confirmando_cancel') {
    if (input === '1') {
      const { pedido_id } = dados_temp;
      queries.cancelarPedido(pedido_id);
      queries.resetSessao(telefone);
      return { resposta: msg.pedidoCancelado(pedido_id), notificacao: null };
    }
    if (input === '2') {
      queries.resetSessao(telefone);
      return { resposta: msg.menuPrincipal(), notificacao: null };
    }
    return { resposta: msg.opcaoInvalida(), notificacao: null };
  }

  // Fallback
  queries.resetSessao(telefone);
  return { resposta: msg.menuPrincipal(), notificacao: null };
}

module.exports = { processarMensagem };
