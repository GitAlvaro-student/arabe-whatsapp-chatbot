const db = require('./database');
const { normAll } = { normAll: (rows) => rows.map(r => Object.assign({}, r)) };

const produtos = [
  { nome: 'Esfiha de carne',   preco: 5.00,  disponivel: 1, quantidade_estoque: 30 },
  { nome: 'Esfiha de queijo',  preco: 5.00,  disponivel: 1, quantidade_estoque: 25 },
  { nome: 'Quibe frito',       preco: 6.00,  disponivel: 1, quantidade_estoque: 20 },
  { nome: 'Tabule (porção)',   preco: 12.00, disponivel: 1, quantidade_estoque: 10 },
  { nome: 'Suco de tamarindo', preco: 8.00,  disponivel: 1, quantidade_estoque: 15 },
];

const total = db.prepare('SELECT COUNT(*) as total FROM produtos').get().total;
if (total > 0) {
  console.log('⚠️  Banco já possui produtos. Seed ignorado.');
  process.exit(0);
}

for (const p of produtos) {
  db.prepare(`
    INSERT INTO produtos (nome, preco, disponivel, quantidade_estoque)
    VALUES (?, ?, ?, ?)
  `).run(p.nome, p.preco, p.disponivel, p.quantidade_estoque);
}

console.log(`✅ ${produtos.length} produtos inseridos com sucesso:`);
produtos.forEach((p, i) =>
  console.log(`   ${i + 1}. ${p.nome} — R$ ${p.preco.toFixed(2)} (estoque: ${p.quantidade_estoque})`)
);
