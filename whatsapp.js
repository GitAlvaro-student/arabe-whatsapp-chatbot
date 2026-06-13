/**
 * whatsapp.js — Integração com WhatsApp via Baileys
 *
 * Como usar:
 *   npm run whatsapp
 *
 * Um QR Code vai aparecer no terminal.
 * Escaneie com o WhatsApp do celular:
 *   Configurações → Dispositivos conectados → Conectar dispositivo
 *
 * Sessão salva em auth_info_baileys/ — nas próximas vezes conecta direto.
 *
 * Comandos da Fatima (mensagens enviadas por ela):
 *   "Obrigado pelo contato!"  → reativa o bot após atendimento humano
 *   "Carlos pronto"           → avisa o cliente Carlos que o pedido está pronto
 */

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const { processarMensagem } = require('./src/bot/fsm');
const { marcarPedidoPronto } = require('./src/db/queries');
const msg = require('./src/bot/messages');

// ─── Inicializa banco e seed automático se vazio ─────────────────────────────
const { getProdutos } = require('./src/db/queries');
if (getProdutos().length === 0) {
  console.log('⚙️  Banco vazio detectado. Rodando seed automático...');
  require('./src/db/seed');
}

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

const FRASE_REATIVAR = 'Obrigado pelo contato!';
const REGEX_PRONTO = /^(.+?)\s+pronto$/i; // ex: "Carlos pronto"

// ─── Função principal ────────────────────────────────────────────────────────
async function iniciarBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
  const { version } = await fetchLatestBaileysVersion();

  console.log(`\n🔄 Iniciando bot com Baileys v${version.join('.')}...\n`);

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    browser: ['Chatbot Arabia', 'Chrome', '1.0.0'],
    logger: require('pino')({ level: 'silent' }),
  });

  // ─── QR Code ───────────────────────────────────────────────────────────────
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('📲 Escaneie o QR Code abaixo com seu WhatsApp:');
      console.log('   (Configurações → Dispositivos conectados → Conectar dispositivo)\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      console.log('\n✅ WhatsApp conectado! Bot da Fatima está ativo.');
      console.log('   Aguardando mensagens...\n');
      console.log('   Comandos disponíveis para a Fatima:');
      console.log('   • "Obrigado pelo contato!" → reativa o bot após atendimento humano');
      console.log('   • "Carlos pronto"          → avisa o cliente que o pedido está pronto\n');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const deveReconectar = statusCode !== DisconnectReason.loggedOut;
      if (deveReconectar) {
        console.log('🔄 Reconectando...');
        iniciarBot();
      } else {
        console.log('⚠️  Sessão encerrada. Delete a pasta auth_info_baileys/ e rode novamente.');
      }
    }
  });

  sock.ev.on('creds.update', saveCreds);

  // ─── Recebimento de mensagens ─────────────────────────────────────────────
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msgItem of messages) {
      try {
        const jid = msgItem.key.remoteJid;
        if (!jid || jid.endsWith('@g.us')) continue;

        const texto =
          msgItem.message?.conversation ||
          msgItem.message?.extendedTextMessage?.text ||
          '';

        if (!texto.trim()) continue;

        // ── Mensagens enviadas pela própria Fatima (fromMe) ────────────────
        if (msgItem.key.fromMe) {

          // Comando: "Carlos pronto" → avisa o cliente
          const matchPronto = texto.trim().match(REGEX_PRONTO);
          if (matchPronto) {
            const nomeCliente = matchPronto[1].trim();
            const resultado = marcarPedidoPronto(nomeCliente);

            if (resultado) {
              const aviso = msg.pedidoPronto(resultado.nomeCliente, resultado.pedidoId);
              await sock.sendMessage(resultado.telefone, { text: aviso });
              console.log(`✅ Pedido #${resultado.pedidoId} marcado como pronto — cliente ${resultado.nomeCliente} avisado`);
            } else {
              console.log(`⚠️  Nenhum pedido confirmado encontrado para o nome: "${nomeCliente}"`);
            }
            continue;
          }

          // Comando: "Obrigado pelo contato!" → reativa o bot
          if (texto.trim() === FRASE_REATIVAR) {
            const { resposta } = await processarMensagem(jid, texto);
            if (resposta) {
              await sock.sendMessage(jid, { text: resposta });
              console.log(`🔄 Bot reativado para [${jid}]`);
            }
          }

          continue;
        }

        // ── Mensagens do cliente ───────────────────────────────────────────
        const telefone = jid;
        console.log(`📨 [${telefone}] "${texto}"`);

        await sock.sendPresenceUpdate('composing', jid);
        await delay(1500);
        await sock.sendPresenceUpdate('paused', jid);

        const { resposta, notificacao } = await processarMensagem(telefone, texto);

        // resposta null = bot pausado (modo atendente)
        if (resposta) {
          await sock.sendMessage(jid, { text: resposta });
          console.log(`📤 Resposta enviada para [${telefone}]`);
        } else {
          console.log(`⏸️  Bot pausado para [${telefone}] — atendimento humano ativo`);
        }

        if (notificacao) {
          console.log('\n' + '─'.repeat(50));
          console.log('📲 NOTIFICAÇÃO PARA A FATIMA:');
          console.log(notificacao);
          console.log('─'.repeat(50) + '\n');

          // Para enviar no WhatsApp da Fatima, descomente e coloque o número dela:
          await sock.sendMessage('551199999999@s.whatsapp.net', { text: notificacao });
        }

      } catch (error) {
        console.error('❌ Erro ao processar mensagem:', error);
      }
    }
  });
}

iniciarBot();
