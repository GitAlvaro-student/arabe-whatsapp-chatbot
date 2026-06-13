const db = require('./database');

// ─── Helpers ────────────────────────────────────────────────────────────────
// node:sqlite retorna objetos null-prototype; this helper normalizes them
const norm = (row) => row ? Object.assign({}, row) : null;
const normAll = (rows) => rows.map(r => Object.assign({}, r));

// ─── Produtos ────────────────────────────────────────────────────────────────
const getProdutos = () =>
  normAll(db.prepare('SELECT * FROM produtos ORDER BY id').all());

const getProdutoById = (id) =>
  norm(db.prepare('SELECT * FROM produtos WHERE id = ?').get(id));

// ─── Clientes ─────────────────────────────────────────────────────────────────
const upsertCliente = (nome, telefone) => {
  const existente = norm(db.prepare('SELECT * FROM clientes WHERE telefone = ?').get(telefone));
  if (existente) {
    if (existente.nome !== nome) {
      db.prepare('UPDATE clientes SET nome = ? WHERE telefone = ?').run(nome, telefone);
    }
    return norm(db.prepare('SELECT * FROM clientes WHERE telefone = ?').get(telefone));
  }
  const result = db.prepare('INSERT INTO clientes (nome, telefone) VALUES (?, ?)').run(nome, telefone);
  return { id: Number(result.lastInsertRowid), nome, telefone };
};

// ─── Pedidos ─────────────────────────────────────────────────────────────────
const criarPedido = (clienteId, itens) => {
  const total = itens.reduce((acc, i) => acc + i.preco_unitario * i.quantidade, 0);

  const pedidoResult = db.prepare(`
    INSERT INTO pedidos (cliente_id, status, total) VALUES (?, 'confirmado', ?)
  `).run(clienteId, total);

  const pedidoId = Number(pedidoResult.lastInsertRowid);

  for (const item of itens) {
    db.prepare(`
      INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario)
      VALUES (?, ?, ?, ?)
    `).run(pedidoId, item.produto_id, item.quantidade, item.preco_unitario);

    db.prepare(`
      UPDATE produtos
      SET quantidade_estoque = MAX(0, quantidade_estoque - ?),
          disponivel = CASE WHEN quantidade_estoque - ? <= 0 THEN 0 ELSE 1 END
      WHERE id = ?
    `).run(item.quantidade, item.quantidade, item.produto_id);
  }

  return { id: pedidoId, total };
};

const getPedidoAtivoPorNome = (nome) => {
  const cliente = norm(db.prepare(
    `SELECT * FROM clientes WHERE LOWER(nome) = LOWER(?)`
  ).get(nome));
  if (!cliente) return null;

  const pedido = norm(db.prepare(`
    SELECT * FROM pedidos
    WHERE cliente_id = ? AND status = 'confirmado'
    ORDER BY criado_em DESC LIMIT 1
  `).get(cliente.id));
  if (!pedido) return null;

  const itens = normAll(db.prepare(`
    SELECT ip.*, p.nome as produto_nome
    FROM itens_pedido ip
    JOIN produtos p ON p.id = ip.produto_id
    WHERE ip.pedido_id = ?
  `).all(pedido.id));

  return { ...pedido, itens };
};

const cancelarPedido = (pedidoId) => {
  const itens = normAll(db.prepare('SELECT * FROM itens_pedido WHERE pedido_id = ?').all(pedidoId));
  for (const item of itens) {
    db.prepare(`
      UPDATE produtos SET quantidade_estoque = quantidade_estoque + ?, disponivel = 1 WHERE id = ?
    `).run(item.quantidade, item.produto_id);
  }
  db.prepare(`UPDATE pedidos SET status = 'cancelado' WHERE id = ?`).run(pedidoId);
};

const getPedidosRecentes = () =>
  normAll(db.prepare(`
    SELECT p.*, c.nome as cliente_nome, c.telefone
    FROM pedidos p
    JOIN clientes c ON c.id = p.cliente_id
    ORDER BY p.criado_em DESC LIMIT 50
  `).all());

const getItensPedido = (pedidoId) =>
  normAll(db.prepare(`
    SELECT ip.*, pr.nome as produto_nome
    FROM itens_pedido ip
    JOIN produtos pr ON pr.id = ip.produto_id
    WHERE ip.pedido_id = ?
  `).all(pedidoId));

// ─── Sessões ─────────────────────────────────────────────────────────────────
const getSessao = (telefone) => {
  const sessao = norm(db.prepare('SELECT * FROM sessoes WHERE telefone = ?').get(telefone));
  if (!sessao) return { telefone, estado: 'menu', dados_temp: {} };
  return { ...sessao, dados_temp: JSON.parse(sessao.dados_temp || '{}') };
};

const setSessao = (telefone, estado, dadosTemp = {}) => {
  db.prepare(`
    INSERT INTO sessoes (telefone, estado, dados_temp, atualizado_em)
    VALUES (?, ?, ?, datetime('now', 'localtime'))
    ON CONFLICT(telefone) DO UPDATE SET
      estado = excluded.estado,
      dados_temp = excluded.dados_temp,
      atualizado_em = excluded.atualizado_em
  `).run(telefone, estado, JSON.stringify(dadosTemp));
};

const resetSessao = (telefone) => setSessao(telefone, 'menu', {});

module.exports = {
  getProdutos, getProdutoById,
  upsertCliente,
  criarPedido, getPedidoAtivoPorNome, cancelarPedido,
  getPedidosRecentes, getItensPedido,
  getSessao, setSessao, resetSessao,
};

const marcarPedidoPronto = (nome) => {
  const cliente = norm(db.prepare(
    `SELECT * FROM clientes WHERE LOWER(nome) = LOWER(?)`
  ).get(nome));
  if (!cliente) return null;

  const pedido = norm(db.prepare(`
    SELECT * FROM pedidos
    WHERE cliente_id = ? AND status = 'confirmado'
    ORDER BY criado_em DESC LIMIT 1
  `).get(cliente.id));
  if (!pedido) return null;

  db.prepare(`UPDATE pedidos SET status = 'pronto' WHERE id = ?`).run(pedido.id);

  return { pedidoId: pedido.id, telefone: cliente.telefone, nomeCliente: cliente.nome };
};

module.exports.marcarPedidoPronto = marcarPedidoPronto;
