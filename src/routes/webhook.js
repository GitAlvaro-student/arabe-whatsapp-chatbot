const express = require('express');
const router = express.Router();
const { processarMensagem } = require('../bot');
const queries = require('../db/queries');

router.post('/', async (req, res) => {
  const { telefone, mensagem } = req.body;
  if (!telefone || !mensagem)
    return res.status(400).json({ erro: 'Campos obrigatórios: telefone, mensagem' });

  try {
    const { resposta, notificacao } = await processarMensagem(telefone, mensagem);
    if (notificacao) {
      console.log('\n' + '─'.repeat(50));
      console.log('📲 NOTIFICAÇÃO PARA A VENDEDORA:');
      console.log(notificacao);
      console.log('─'.repeat(50) + '\n');
    }
    return res.json({ resposta });
  } catch (err) {
    console.error('Erro:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor' });
  }
});

router.get('/produtos', (req, res) => {
  res.json(queries.getProdutos());
});

router.patch('/produtos/:id/estoque', (req, res) => {
  const { id } = req.params;
  const { quantidade_estoque } = req.body;
  if (quantidade_estoque === undefined || isNaN(parseInt(quantidade_estoque)))
    return res.status(400).json({ erro: 'Informe quantidade_estoque' });

  const qtd = Math.max(0, parseInt(quantidade_estoque));
  const db = require('../db/database');
  db.prepare(`UPDATE produtos SET quantidade_estoque = ?, disponivel = ? WHERE id = ?`)
    .run(qtd, qtd > 0 ? 1 : 0, id);
  res.json({ ok: true, id, quantidade_estoque: qtd });
});

router.get('/pedidos', (req, res) => {
  const pedidos = queries.getPedidosRecentes();
  const resultado = pedidos.map(p => ({
    ...p,
    itens: queries.getItensPedido(p.id)
  }));
  res.json(resultado);
});

module.exports = router;
