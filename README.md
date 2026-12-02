const {default: makeWASocket, useMultiFileAuthState, DisconnectReason} = require('@whiskeysockets/baileys');
const pino = require('pino');
const PHONE = '93708040738';
async function start() {
const {state, saveCreds} = await useMultiFileAuthState('session');
const sock = makeWASocket({auth: state, logger: pino({level: 'silent'}), printQRInTerminal: false, browser: ['HABIB-BOT', 'Chrome', '1.0']});
sock.ev.on('creds.update', saveCreds);
if(!state.creds.registered){
setTimeout(async () => {
try{
let code = await sock.requestPairingCode(PHONE);
console.log('کود تو این است: ' + code);
} catch(e){ console.log('خطا: ' + e.message); }
}, 3000);
}
sock.ev.on('connection.update', (u) => {
const {connection, lastDisconnect} = u;
if(connection === 'open') console.log('HABIB-BOT وصل شد!');
if(connection === 'close'){
const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
console.log('قطع شد، دوباره وصل میشوم...');
if(shouldReconnect) start();
}
});
sock.ev.on('messages.upsert', async (m) => {
const msg = m.messages[0];
if(!msg.message || msg.key.fromMe) return;
const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
const from = msg.key.remoteJid;
if(text === '.menu' || text === '.help'){
await sock.sendMessage(from, {text: 'HABIB-BOT\n\n.menu - منو\n.ping - تست\n.habib - درباره'});
}
if(text === '.ping'){
await sock.sendMessage(from, {text: 'Pong! HABIB-BOT'});
}
if(text === '.habib'){
await sock.sendMessage(from, {text: 'سلام! من HABIB-BOT هستم'});
}
});
}
start();
