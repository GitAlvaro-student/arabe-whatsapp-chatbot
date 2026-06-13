require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

const webhookRouter = require('./routes/webhook');
app.use('/webhook', webhookRouter);

// Seed automático se vazio
const { getProdutos } = require('./db/queries');
if (getProdutos().length === 0) {
  console.log('⚙️  Banco vazio detectado. Rodando seed automático...');
  require('./db/seed');
}

app.listen(PORT, () => {
  console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📱 Interface de simulação: http://localhost:${PORT}`);
  console.log(`🔗 Webhook: POST http://localhost:${PORT}/webhook`);
  console.log(`📦 Produtos: GET  http://localhost:${PORT}/webhook/produtos`);
  console.log(`📋 Pedidos:  GET  http://localhost:${PORT}/webhook/pedidos\n`);
});
