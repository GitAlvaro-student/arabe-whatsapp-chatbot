# 🥙 Chatbot de Pedidos — Comida Árabe

Protótipo acadêmico de chatbot para WhatsApp voltado para pequenos vendedores autônomos. Desenvolvido como projeto final de curso de Inteligência Artificial.

---

## 📌 Objetivo

Automatizar o atendimento via WhatsApp de uma vendedora de comida árabe que atende em feiras de condomínio. O bot recebe pedidos, controla estoque e notifica a vendedora — sem precisar que ela responda cada mensagem manualmente.

O projeto usa como caso de referência a persona fictícia **Fatima**, vendedora autônoma que recebia pedidos de forma informal e perdia tempo respondendo as mesmas perguntas repetidas, esquecia confirmações e não tinha controle claro do estoque.

---

## 🤖 Como o bot funciona

O bot opera como uma **máquina de estados finitos (FSM)** — toda a lógica é determinística, sem IA generativa. Cada mensagem do cliente avança o fluxo para o próximo estado até completar o pedido.

**Fluxo principal:**
```
Cliente manda "oi"
  → Menu principal
    → Ver cardápio
    → Fazer pedido → Nome → Escolher item → Quantidade → Confirmar
    → Ver meu pedido
    → Cancelar pedido
    → Falar com atendente (pausa o bot)
    → Ligar para nós
```

**Comandos da vendedora:**
| Comando | Efeito |
|---|---|
| `Carlos pronto` | Avisa o cliente que o pedido está pronto |
| `Obrigado pelo contato!` | Reativa o bot após atendimento humano |

---

## 🛠️ Tecnologias utilizadas

| Tecnologia | Versão | Função |
|---|---|---|
| Node.js | 22.5+ | Runtime (inclui SQLite nativo) |
| Express | 4.x | Servidor HTTP e API REST |
| SQLite | 3.51.2 | Banco de dados (via `node:sqlite` embutido) |
| Baileys | 6.x | Conexão com WhatsApp via QR Code |
| qrcode-terminal | 0.12.x | Exibe QR Code no terminal |
| dotenv | 16.x | Variáveis de ambiente |

> **Sem dependências nativas.** O projeto usa o módulo `node:sqlite` embutido no Node.js 22 — não é necessário compilar nada.

---

## 📁 Estrutura do projeto

```
chatbot-arabia/
├── src/
│   ├── bot/
│   │   ├── index.js        # Entrada do bot
│   │   ├── fsm.js          # Máquina de estados (lógica da conversa)
│   │   └── messages.js     # Textos de todas as respostas
│   ├── db/
│   │   ├── database.js     # Conexão SQLite + criação das tabelas
│   │   ├── seed.js         # Popula produtos iniciais
│   │   └── queries.js      # Funções de acesso ao banco
│   ├── routes/
│   │   └── webhook.js      # Rotas da API REST
│   └── server.js           # Servidor Express (simulação web)
├── public/
│   └── index.html          # Interface web de simulação
├── data/
│   └── chatbot.db          # Banco SQLite (gerado automaticamente)
├── whatsapp.js             # Integração com WhatsApp via Baileys
├── .env.example            # Modelo de variáveis de ambiente
└── package.json
```

---

## ⚙️ Pré-requisitos

- **Node.js v22.5 ou superior** — para usar o `node:sqlite` embutido
  - Verifique com: `node -v`
  - Download: https://nodejs.org

---

## 🚀 Como executar

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/chatbot-arabia.git
cd chatbot-arabia
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo de exemplo e edite com os dados reais:

```bash
cp .env.example .env
```

Edite o `.env`:

```env
PORT=3000
VENDEDORA_NOME=Fatima
PIX_CHAVE=fatima@email.com
VENDEDORA_WHATSAPP=5511999999999
FONE_CONTATO=(11) 99999-9999
```

> O número em `VENDEDORA_WHATSAPP` deve conter apenas dígitos: `55` (Brasil) + DDD + número.

### 4. Execute o bot no WhatsApp

```bash
npm run whatsapp
```

Um QR Code vai aparecer no terminal. Escaneie com o WhatsApp:

> **Configurações → Dispositivos conectados → Conectar dispositivo**

A sessão fica salva na pasta `auth_info_baileys/` — nas próximas execuções o bot conecta direto, sem precisar escanear novamente.

### 4b. Executar a simulação web (opcional)

Para testar sem WhatsApp, via interface no navegador:

```bash
npm start
```

Acesse: **http://localhost:3000**

A interface tem três abas: **Chat** (simula clientes), **Estoque** (controle de quantidades) e **Pedidos** (painel de pedidos recebidos).

---

## 🗄️ Banco de dados

O banco é criado automaticamente na primeira execução em `data/chatbot.db`. Os 5 produtos iniciais são inseridos automaticamente se o banco estiver vazio.

**Para resetar o banco:**
```bash
del data\chatbot.db      # Windows
rm data/chatbot.db       # Linux/Mac
```

Na próxima execução o banco é recriado do zero.

---

## 📡 API REST

Disponível ao rodar `npm start`:

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/webhook` | Envia mensagem ao bot |
| `GET` | `/webhook/produtos` | Lista produtos e estoque |
| `PATCH` | `/webhook/produtos/:id/estoque` | Atualiza estoque |
| `GET` | `/webhook/pedidos` | Lista pedidos recentes |

---

## ⚠️ Observações

- Este projeto usa a biblioteca **Baileys**, que conecta ao WhatsApp via engenharia reversa do protocolo. Isso viola os Termos de Uso do WhatsApp e não é adequado para uso em produção.
- Para um produto real, a evolução natural seria migrar para a **WhatsApp Cloud API** (Meta for Developers), que é a integração oficial e suportada.
- O protótipo foi desenvolvido para fins acadêmicos e testado em ambiente controlado.

---
