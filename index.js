const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let sock;
let lastCode = "";

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  sock = makeWASocket({ logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: false, browser: ["HABIB-MD", "Chrome", "1.0"] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅ HABIB-MD Connected!');
    }
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
    if (text.toLowerCase() === '.menu' || text.toLowerCase() === 'hi' || text.toLowerCase() === 'hello') {
      await sock.sendMessage(from, { text: "👋 سلام! من *HABIB-MD* هستم\n\n.men - منو\n.ping - چک" });
    }
    if (text.toLowerCase() === '.ping') {
      await sock.sendMessage(from, { text: "🏓 Pong! بات آنلاین است ✅" });
    }
  });
}
startBot();

app.get('/', (req, res) => {
  res.send(`
  <html><head><title>HABIB-MD</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>
  body{background:#0f1115;color:white;text-align:center;font-family:sans-serif;padding:20px}
  .logo{width:90px;height:90px;background:#ff3b3b;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:40px;margin:20px auto}
  h1{color:#ff3b3b} input{width:90%;padding:14px;border-radius:10px;border:none;margin:15px 0;font-size:16px;text-align:center}
  button{background:#ff3b3b;color:white;border:none;padding:14px 20px;border-radius:10px;width:90%;font-size:16px;font-weight:bold}
  .code{margin-top:20px;background:#222;padding:15px;border-radius:10px;font-size:22px;letter-spacing:3px}
  </style></head><body>
  <div class="logo">🤖</div><h1>HABIB-MD</h1><p>Connect your WhatsApp account</p>
  <form method="POST" action="/pair"><input name="number" placeholder="9370*******  (93 for Afghanistan)" required><br><button>🔑 Generate Pair Code</button></form>
  <div class="code">${lastCode ? "Your Code: " + lastCode : "Your pair code will appear here"}</div>
  <p style="margin-top:30px;color:#888">© 2026 HABIB-MD | Powered By Habib</p>
  </body></html>`);
});

app.post('/pair', async (req, res) => {
  let num = req.body.number.replace(/[^0-9]/g, "");
  if (!sock) return res.send("Bot not started yet, try again");
  try {
    let code = await sock.requestPairingCode(num);
    lastCode = code;
    res.redirect('/?code=' + code);
  } catch(e) { res.send("Error: " + e.message + " <br><a href='/'>Back</a>"); }
});

app.listen(PORT, () => console.log("Server on " + PORT));
