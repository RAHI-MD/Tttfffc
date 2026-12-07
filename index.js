const fs = require('fs');
const path = require('path');
const cfg = require('./config');
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

// ================== SHORTCUTS ==================
const TOKEN = cfg.BOT_TOKEN;
const CHANNEL_LINK = cfg.CHANNEL_LINK;
const MENU_IMAGE = cfg.MENU_IMAGE;
const WELCOME_IMAGE = cfg.WELCOME_IMAGE;
const GOODBYE_IMAGE = cfg.GOODBYE_IMAGE;
const BOT_NAME = cfg.BOT_NAME;
const BOT_SHORT = cfg.BOT_SHORT;
const DEVELOPER = cfg.DEVELOPER;
const DEVELOPER_URL = cfg.DEVELOPER_URL;
const OWNER_ID = cfg.OWNER_ID;
const PTERO_URL = cfg.PTERO_URL;
const PTERO_API_KEY = cfg.PTERO_API_KEY;
const PTERO_SERVER_ID = cfg.PTERO_SERVER_ID;
const USERBOT_API_ID = cfg.USERBOT_API_ID;
const USERBOT_API_HASH = cfg.USERBOT_API_HASH;
const USERBOT_SESSION = cfg.USERBOT_SESSION;

if (!TOKEN || TOKEN === 'YOUR_BOT_TOKEN_HERE') {
  console.error('❌ Set BOT_TOKEN in config.js');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// ================== FONT HELPERS ==================
const bold = (s) => s.replace(/[A-Za-z0-9]/g, (c) => {
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(0x1d5d4 + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(0x1d5ee + k - 97);
  if (k >= 48 && k <= 57) return String.fromCodePoint(0x1d7ec + k - 48);
  return c;
});
const italic = (s) => s.replace(/[A-Za-z]/g, (c) => {
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(0x1d608 + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(0x1d622 + k - 97);
  return c;
});
const mono = (s) => s.replace(/[A-Za-z0-9]/g, (c) => {
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(0x1d670 + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(0x1d68a + k - 97);
  if (k >= 48 && k <= 57) return String.fromCodePoint(0x1d7f6 + k - 48);
  return c;
});
const boldItalic = (s) => s.replace(/[A-Za-z]/g, (c) => {
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(0x1d63c + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(0x1d656 + k - 97);
  return c;
});
const outline = (s) => s.replace(/[A-Za-z0-9]/g, (c) => {
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(0x1d538 + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(0x1d552 + k - 97);
  if (k >= 48 && k <= 57) return String.fromCodePoint(0x1d7d8 + k - 48);
  return c;
});
const smallCaps = (s) => {
  const m = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ',
    k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ',
    u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
  return s.toLowerCase().replace(/[a-z]/g, (c) => m[c] || c);
};

// ================== PREMIUM SYSTEM ==================
const PREM_FILE = path.join(__dirname, 'premium.json');
let premiumUsers = new Set();

function loadPremium() {
  try {
    if (fs.existsSync(PREM_FILE)) {
      const data = JSON.parse(fs.readFileSync(PREM_FILE, 'utf8'));
      premiumUsers = new Set(data.users || []);
    }
  } catch (e) { console.error('premium load fail:', e.message); }
}
function savePremium() {
  try {
    fs.writeFileSync(PREM_FILE, JSON.stringify({ users: [...premiumUsers] }, null, 2));
  } catch (e) { console.error('premium save fail:', e.message); }
}
loadPremium();

const isOwner = (userId) => Number(userId) === Number(OWNER_ID);
const isPremium = (userId) => isOwner(userId) || premiumUsers.has(Number(userId));

// Reusable premium gate
function premiumGate(msg) {
  if (!isPremium(msg.from.id)) {
    bot.sendMessage(msg.chat.id,
      `💎 ${bold('PREMIUM ONLY')}\n${italic('Pterodactyl panel is premium.')}\nContact: ${DEVELOPER}`,
      { parse_mode: 'HTML' });
    return false;
  }
  return true;
}

// ================== API HELPERS ==================
const e = (url) => encodeURIComponent(url);

const APIS = {
  audio: (url) => [
    { name: "kirax", url: `https://kiraxmd-api.vercel.app/api/play?query=${e(url)}` },
    { name: "xeno", url: `https://xenoytdl-2.vercel.app/api/youtube?url=${e(url)}` },
    { name: "jerry", url: `https://jerrycoder.oggyapi.workers.dev/down/ytmp3-v1?url=${e(url)}` },
    { name: "siputzx", url: `https://api.siputzx.my.id/api/d/ytmp3?url=${e(url)}` },
    { name: "elite", url: `https://eliteprotech-apis.zone.id/ytdown?format=mp3&url=${e(url)}` },
  ],
  video: (url) => [
    { name: "xeno", url: `https://xenoytdl-2.vercel.app/api/youtube?url=${e(url)}` },
    { name: "jerry", url: `https://jerrycoder.oggyapi.workers.dev/down/ytmp4-v1?url=${e(url)}` },
    { name: "siputzx", url: `https://api.siputzx.my.id/api/d/ytmp4?url=${e(url)}` },
    { name: "elite", url: `https://eliteprotech-apis.zone.id/ytdown?format=mp4&url=${e(url)}` },
  ],
  terabox: (url) => [
    { name: "jerry", url: `https://jerrycoder.oggyapi.workers.dev/down/terabx?url=${e(url)}` },
  ],
};

const isYouTubeUrl = (s) => /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(s);
const isTeraboxUrl = (s) => /^(https?:\/\/)?(www\.)?(terabox\.com|1024tera\.com|teraboxapp\.com)\//i.test(s);

async function searchYouTube(query) {
  try {
    const res = await axios.get(`https://kiraxmd-api.vercel.app/api/play?query=${e(query)}`, { timeout: 20000 });
    const data = res.data;
    const r = data.result || data.data || data;
    if (!r) throw new Error('No result');
    return { title: r.title || query, url: r.url || r.link || r.video_url || r.youtube || null };
  } catch (err) {
    console.error('YT search error:', err.message);
    return null;
  }
}

async function tryDownload(type, ytUrl) {
  for (const api of APIS[type](ytUrl)) {
    try {
      const res = await axios.get(api.url, { timeout: 25000 });
      const d = res.data;
      const media = d?.result?.url || d?.result?.download || d?.result?.mp3 ||
        d?.result?.mp4 || d?.url || d?.download || d?.data?.url ||
        d?.link || d?.mp3 || d?.mp4 || null;
      if (media && typeof media === 'string' && media.startsWith('http')) {
        return { ok: true, api: api.name, url: media, title: d?.result?.title || d?.title || null };
      }
    } catch (err) { console.error(`${api.name} failed:`, err.message); }
  }
  return { ok: false };
}

async function tryTerabox(url) {
  for (const api of APIS.terabox(url)) {
    try {
      const res = await axios.get(api.url, { timeout: 30000 });
      const d = res.data;
      const media = d?.result?.url || d?.result?.download || d?.url ||
        d?.download || d?.data?.url || d?.link || null;
      if (media && typeof media === 'string' && media.startsWith('http')) {
        return { ok: true, api: api.name, url: media, title: d?.result?.title || d?.title || null };
      }
    } catch (err) { console.error(`${api.name} failed:`, err.message); }
  }
  return { ok: false };
}

// ================== PTERODACTYL ==================
const pteroApi = axios.create({
  baseURL: `${PTERO_URL}/api/client`,
  headers: {
    Authorization: `Bearer ${PTERO_API_KEY}`,
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
});

async function getServerResources() {
  const res = await pteroApi.get(`/servers/${PTERO_SERVER_ID}/resources`);
  return res.data.attributes;
}
async function getServerInfo() {
  const res = await pteroApi.get(`/servers/${PTERO_SERVER_ID}`);
  return res.data.attributes;
}
async function sendPowerSignal(signal) {
  await pteroApi.post(`/servers/${PTERO_SERVER_ID}/power`, { signal });
}

function formatResources(r) {
  const cpu = r.resources.cpu_absolute.toFixed(1);
  const mem = (r.resources.memory_bytes / 1024 / 1024).toFixed(0);
  const disk = (r.resources.disk_bytes / 1024 / 1024).toFixed(0);
  const state = r.current_state;
  const uptime = r.resources.uptime ? Math.floor(r.resources.uptime / 1000 / 60) : 0;
  const emoji = state === 'running' ? '🟢' : state === 'offline' ? '🔴' : '🟡';
  return `
╭━━━━━━━━━━━━━━━━━━╮
   ${emoji} ${bold('SERVER STATUS')} ${emoji}
╰━━━━━━━━━━━━━━━━━━╯
      ✦ ━━━━━━━ ✦

📡 ${bold('State')}   : ${boldItalic(state.toUpperCase())}
⚙️ ${bold('CPU')}     : ${mono(cpu + '%')}
🧠 ${bold('RAM')}     : ${mono(mem + ' MB')}
💾 ${bold('Disk')}    : ${mono(disk + ' MB')}
⏱ ${bold('Uptime')}  : ${mono(uptime + ' min')}

✦ ━━━━━━━ ✦
${italic('Powered by')} ${BOT_SHORT}
  `;
}

async function doPower(chatId, signal, text) {
  try {
    await sendPowerSignal(signal);
    bot.sendMessage(chatId, `✅ ${boldItalic(text)}`, { parse_mode: 'HTML' });
  } catch (e) {
    bot.sendMessage(chatId, `❌ ${bold('Error:')} ${e.message}`, { parse_mode: 'HTML' });
  }
}

// ================== USERBOT ==================
let userbotClient = null;
let tgcallsLib = null;
const voiceCalls = new Map();

async function initUserbot() {
  if (userbotClient) return userbotClient;
  if (!USERBOT_SESSION || !USERBOT_API_ID || USERBOT_SESSION === 'your_session_string') {
    throw new Error('Userbot not configured in config.js');
  }
  const { TelegramClient } = require('telegram');
  const { StringSession } = require('telegram/sessions');
  userbotClient = new TelegramClient(new StringSession(USERBOT_SESSION), USERBOT_API_ID, USERBOT_API_HASH, { connectionRetries: 5 });
  await userbotClient.connect();
  console.log('✅ Userbot connected');
  return userbotClient;
}
async function joinVoiceChat(chatId) {
  const client = await initUserbot();
  if (!tgcallsLib) tgcallsLib = require('tgcallsjs');
  const entity = await client.getEntity(chatId);
  const tg = new tgcallsLib.TGCallsJs(client, entity);
  await tg.join();
  voiceCalls.set(chatId, { tg, client });
  return tg;
}
async function leaveVoiceChat(chatId) {
  const entry = voiceCalls.get(chatId);
  if (!entry) return false;
  try { await entry.tg.leave(); } catch {}
  voiceCalls.delete(chatId);
  return true;
}
async function streamSong(chatId, audioUrl) {
  let entry = voiceCalls.get(chatId);
  if (!entry) { await joinVoiceChat(chatId); entry = voiceCalls.get(chatId); }
  if (!entry) throw new Error('Not in VC');
  await entry.tg.streamAudio(audioUrl);
}

// ================== COMMANDS LIST ==================
const commands = [
  '/start', '/help', '/play', '/video', '/terabox', '/join', '/leave', '/playvc',
  '/skip', '/stop', '/pause', '/resume', '/volume', '/loop', '/shuffle', '/queue',
  '/nowplaying', '/lyrics', '/search', '/song', '/artist', '/album', '/playlist',
  '/radio', '/trending', '/top', '/new', '/history', '/favorite', '/like',
  '/dislike', '/share', '/download', '/info', '/stats', '/ping', '/uptime',
  '/speed', '/settings', '/language', '/theme', '/mode', '/admin', '/ban',
  '/unban', '/mute', '/unmute', '/kick', '/warn', '/clear', '/reset', '/reload',
  '/backup', '/restore', '/invite', '/support', '/about', '/privacy', '/terms',
  '/feedback', '/report', '/ptero', '/server', '/status', '/startserver',
  '/stopserver', '/restartserver', '/killserver', '/resources', '/serverinfo',
  '/setwelcome', '/setgoodbye', '/welcome', '/goodbye', '/developer',
  '/testwelcome', '/testgoodbye',
  '/addprem', '/delprem', '/premlist', '/myplan'
];

// ================== WELCOME / GOODBYE ==================
const welcomeSettings = {};
const goodbyeSettings = {};

async function getMemberCount(chatId) { try { return await bot.getChatMembersCount(chatId); } catch { return 'N/A'; } }
function prettyTime() { const d = new Date(); const p = (x) => String(x).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}`; }

function buildWelcomeCaption(mention, chatTitle, count, timeStr) {
  return `
╔═══════════════════════╗
   👑 ${bold('WELCOME')} 👑
╚═══════════════════════╝

      ✦ ━━━━━━━━━━━ ✦

🎉 ${italic('A new star has joined the galaxy!')}

╭───────────────────────╮
│  🏷️  ${bold('Member')}  : ${mention}
│  🏰  ${bold('Chat')}    : ${italic(chatTitle)}
│  👥  ${bold('Members')} : ${mono(count)}
│  🕐  ${bold('Joined')}  : ${mono(timeStr)}
╰───────────────────────╯

      ✦ ━━━━━━━━━━━ ✦

🎧 ${italic('Grab your headphones & enjoy the vibes!')}

╭───────────────────────╮
│  ${BOT_NAME}
│  👨‍💻 ${bold('Dev')} → ${DEVELOPER}
╰───────────────────────╯
`;
}
function buildGoodbyeCaption(mention, chatTitle, count, timeStr) {
  return `
╔═══════════════════════╗
    💔 ${bold('GOODBYE')} 💔
╚═══════════════════════╝

      ✦ ━━━━━━━━━━━ ✦

😢 ${italic('A shining star has left the sky...')}

╭───────────────────────╮
│  🏷️  ${bold('Member')}  : ${mention}
│  🏰  ${bold('Chat')}    : ${italic(chatTitle)}
│  👥  ${bold('Members')} : ${mono(count)}
│  🕐  ${bold('Left at')} : ${mono(timeStr)}
╰───────────────────────╯

      ✦ ━━━━━━━━━━━ ✦

🌙 ${italic('We hope you come back soon!')}

╭───────────────────────╮
│  ${BOT_NAME}
│  👨‍💻 ${bold('Dev')} → ${DEVELOPER}
╰───────────────────────╯
`;
}

// ================== MENU ==================
const menuCaption = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
   ${BOT_NAME}
╰━━━━━━━━━━━━━━━━━━━━━━╯

      ✦ ━━━━━━━━━━━ ✦

💎 ${italic('The Ultimate Music & Server Bot')}

✦ ━━━━━━━━━━━ ✦

╭─ 🎼 ${bold('MUSIC SUITE')} ─────────╮
│  🎵 ${smallCaps('play')} · ⏭ ${smallCaps('skip')} · ⏸ ${smallCaps('pause')}
│  🔊 ${smallCaps('join vc')} · 🎶 ${smallCaps('playvc')}
╰──────────────────────────╯

╭─ ⚡ ${bold('SERVER CONTROL')} ──────╮
│  🎮 ${smallCaps('start')} · ⏹ ${smallCaps('stop')} · 🔄 ${smallCaps('restart')}
│  📊 ${smallCaps('live resources')} · 💀 ${smallCaps('kill')}
│  ${italic('* premium only')}
╰──────────────────────────╯

╭─ 💎 ${bold('PREMIUM')} ─────────────╮
│  ➕ ${mono('/addprem')} · ➖ ${mono('/delprem')}
│  📋 ${mono('/premlist')} · 👤 ${mono('/myplan')}
╰──────────────────────────╯

╭─ 🛡️ ${bold('COMMUNITY')} ───────────╮
│  👋 ${smallCaps('welcome')} · 💔 ${smallCaps('goodbye')}
╰──────────────────────────╯

✦ ━━━━━━━━━━━ ✦

📌 ${bold(commands.length + '+')} ${bold('Commands')}  •  ${mono('/help')}

╭━━━━━━━━━━━━━━━━━━━━━━╮
   ✨ ${outline('Powered by Pterodactyl')} ✨
   👨‍💻 ${bold('Developer')} → ${DEVELOPER}
╰━━━━━━━━━━━━━━━━━━━━━━╯
`;

function getMainMenu() {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: `🎵 ${bold('Play')}`, callback_data: 'cmd_play' }, { text: `⏭ ${bold('Skip')}`, callback_data: 'cmd_skip' }],
        [{ text: `⏸ ${bold('Pause')}`, callback_data: 'cmd_pause' }, { text: `▶️ ${bold('Resume')}`, callback_data: 'cmd_resume' }],
        [{ text: `🎮 ${bold('Server Panel')}`, callback_data: 'cmd_ptero' }, { text: `📊 ${bold('Status')}`, callback_data: 'cmd_status' }],
        [{ text: `💎 ${bold('Premium List')}`, callback_data: 'cmd_premlist' }, { text: `👤 ${bold('My Plan')}`, callback_data: 'cmd_myplan' }],
        [{ text: `📖 ${bold('Help')}`, callback_data: 'cmd_help' }, { text: `📢 ${bold('View Channel')}`, url: CHANNEL_LINK }],
        [{ text: `👨‍💻 ${bold('Developer')} • ${DEVELOPER}`, url: DEVELOPER_URL }]
      ]
    }
  };
}

// ================== /start ==================
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  try {
    await bot.sendPhoto(chatId, MENU_IMAGE, { caption: menuCaption, parse_mode: 'HTML', ...getMainMenu() });
  } catch {
    bot.sendMessage(chatId, menuCaption, { parse_mode: 'HTML', ...getMainMenu() });
  }
});

// ================== /help ==================
bot.onText(/\/help/, (msg) => {
  bot.sendMessage(msg.chat.id, `
╭━━━ 📖 ${bold('COMMAND LIST')} ━━━╮
${bold('Total:')} ${boldItalic(commands.length + ' commands')}
╰━━━━━━━━━━━━━━━━━━━━━╯

${commands.map(c => `• ${mono(c)}`).join('  ')}

👨‍💻 ${bold('Developer')}: ${DEVELOPER}
${BOT_NAME}
  `, { parse_mode: 'HTML' });
});

// ================== /developer ==================
bot.onText(/\/developer/, (msg) => {
  bot.sendMessage(msg.chat.id, `
👨‍💻 ${bold('DEVELOPER')}
━━━━━━━━━━━━━━━━━
${italic('Made with ❤️ by')} ${bold('Rahi')}
📩 ${DEVELOPER}
${BOT_NAME}
  `, { parse_mode: 'HTML' });
});

// ================== PREMIUM COMMANDS ==================
bot.onText(/\/addprem(?:\s+(\d+))?/, (msg, match) => {
  const chatId = msg.chat.id;
  if (!isOwner(msg.from.id)) return bot.sendMessage(chatId, `❌ ${bold('Owner only.')}`, { parse_mode: 'HTML' });
  let targetId = match[1] ? Number(match[1]) : null;
  if (!targetId && msg.reply_to_message) targetId = msg.reply_to_message.from.id;
  if (!targetId) return bot.sendMessage(chatId, `💎 ${italic('Usage:')} ${mono('/addprem <id>')} ${italic('or reply')}`, { parse_mode: 'HTML' });
  if (premiumUsers.has(targetId)) return bot.sendMessage(chatId, `⚠️ ${bold('Already premium')}: ${mono(targetId)}`, { parse_mode: 'HTML' });
  premiumUsers.add(targetId);
  savePremium();
  bot.sendMessage(chatId, `
✅ ${bold('PREMIUM ADDED')}
━━━━━━━━━━━━━━━━━
🆔 ${bold('User')}   : ${mono(targetId)}
👥 ${bold('Total')}  : ${mono(premiumUsers.size)}
${BOT_NAME}
  `, { parse_mode: 'HTML' });
  bot.sendMessage(targetId, `💎 ${bold('PREMIUM ACTIVATED!')}\n${italic('Enjoy premium features.')}\n${BOT_NAME}`, { parse_mode: 'HTML' }).catch(() => {});
});

bot.onText(/\/delprem(?:\s+(\d+))?/, (msg, match) => {
  const chatId = msg.chat.id;
  if (!isOwner(msg.from.id)) return bot.sendMessage(chatId, `❌ ${bold('Owner only.')}`, { parse_mode: 'HTML' });
  let targetId = match[1] ? Number(match[1]) : null;
  if (!targetId && msg.reply_to_message) targetId = msg.reply_to_message.from.id;
  if (!targetId) return bot.sendMessage(chatId, `💎 ${italic('Usage:')} ${mono('/delprem <id>')}`, { parse_mode: 'HTML' });
  if (!premiumUsers.has(targetId)) return bot.sendMessage(chatId, `⚠️ ${bold('Not premium')}: ${mono(targetId)}`, { parse_mode: 'HTML' });
  premiumUsers.delete(targetId);
  savePremium();
  bot.sendMessage(chatId, `✅ ${bold('PREMIUM REMOVED')}\n🆔 ${mono(targetId)}\n👥 ${mono(premiumUsers.size)}`, { parse_mode: 'HTML' });
});

bot.onText(/\/premlist/, (msg) => {
  const chatId = msg.chat.id;
  if (isOwner(msg.from.id)) {
    const list = [...premiumUsers];
    const body = list.length ? list.map((id, i) => `${i + 1}. ${mono(id)}`).join('\n') : italic('No premium users.');
    bot.sendMessage(chatId, `💎 ${bold('PREMIUM USERS')}\n━━━━━━━━━━━━━━━━━\n${body}\n\n👥 ${bold('Total')}: ${mono(list.length)}`, { parse_mode: 'HTML' });
  } else {
    bot.sendMessage(chatId, `💎 ${bold('PREMIUM USERS')}\n👥 ${bold('Total')}: ${mono(premiumUsers.size)}\n${italic('Full list is owner-only.')}`, { parse_mode: 'HTML' });
  }
});

bot.onText(/\/myplan/, (msg) => {
  const owner = isOwner(msg.from.id);
  const prem = premiumUsers.has(msg.from.id);
  const status = owner ? '👑 OWNER' : prem ? '💎 PREMIUM' : '👤 FREE';
  bot.sendMessage(msg.chat.id, `👤 ${bold('YOUR PLAN')}\n━━━━━━━━━━━━━━━━━\n🆔 ${mono(msg.from.id)}\n🏷️ ${boldItalic(msg.from.first_name || 'User')}\n💠 ${boldItalic(status)}\n${BOT_NAME}`, { parse_mode: 'HTML' });
});

// ================== /play ==================
bot.onText(/\/play(?:\s+(.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const query = match[1];
  if (!query) return bot.sendMessage(chatId, `🎵 ${italic('Usage:')} ${mono('/play song name')}`, { parse_mode: 'HTML' });
  const statusMsg = await bot.sendMessage(chatId, `🎧 ${bold('PROCESSING...')}\n🔍 ${italic(query)}`, { parse_mode: 'HTML' });
  try {
    let ytUrl = query, title = query;
    if (!isYouTubeUrl(query)) {
      const s = await searchYouTube(query);
      if (!s || !s.url) throw new Error('Song not found');
      ytUrl = s.url; title = s.title || query;
    }
    const result = await tryDownload('audio', ytUrl);
    if (!result.ok) throw new Error('All audio APIs failed');
    title = result.title || title;
    if (voiceCalls.has(chatId)) {
      try {
        await streamSong(chatId, result.url);
        await bot.editMessageText(`🎶 ${bold('STREAMING IN VC')}\n🎵 ${bold(title)}\n📥 ${italic(result.api)}`, { chat_id: chatId, message_id: statusMsg.message_id, parse_mode: 'HTML' });
        return;
      } catch {}
    }
    await bot.sendAudio(chatId, result.url, {
      caption: `🎵 ${bold(title)}\n━━━━━━━━━━━━━━━━━\n${BOT_NAME}\n👨‍💻 ${bold('Dev')} → ${DEVELOPER}`,
      parse_mode: 'HTML', title, performer: BOT_SHORT
    });
    await bot.deleteMessage(chatId, statusMsg.message_id).catch(() => {});
  } catch (err) {
    bot.editMessageText(`❌ ${bold('Error:')} ${err.message}`, { chat_id: chatId, message_id: statusMsg.message_id, parse_mode: 'HTML' }).catch(() => {});
  }
});

// ================== /video ==================
bot.onText(/\/video(?:\s+(.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const query = match[1];
  if (!query) return bot.sendMessage(chatId, `🎬 ${italic('Usage:')} ${mono('/video song name')}`, { parse_mode: 'HTML' });
  const status = await bot.sendMessage(chatId, `🎬 ${bold('PROCESSING...')}\n🔍 ${italic(query)}`, { parse_mode: 'HTML' });
  try {
    let ytUrl = query, title = query;
    if (!isYouTubeUrl(query)) {
      const s = await searchYouTube(query);
      if (!s || !s.url) throw new Error('Video not found');
      ytUrl = s.url; title = s.title || query;
    }
    const result = await tryDownload('video', ytUrl);
    if (!result.ok) throw new Error('All video APIs failed');
    await bot.sendVideo(chatId, result.url, {
      caption: `🎬 ${bold(result.title || title)}\n━━━━━━━━━━━━━━━━━\n${BOT_NAME}`,
      parse_mode: 'HTML'
    });
    await bot.deleteMessage(chatId, status.message_id).catch(() => {});
  } catch (err) {
    bot.editMessageText(`❌ ${bold('Error:')} ${err.message}`, { chat_id: chatId, message_id: status.message_id, parse_mode: 'HTML' }).catch(() => {});
  }
});

// ================== /terabox ==================
bot.onText(/\/terabox(?:\s+(.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const url = match[1];
  if (!url || !isTeraboxUrl(url)) return bot.sendMessage(chatId, `📦 ${italic('Usage:')} ${mono('/terabox <link>')}`, { parse_mode: 'HTML' });
  const status = await bot.sendMessage(chatId, `📦 ${bold('TERABOX...')}\n⏳ ${italic('Fetching...')}`, { parse_mode: 'HTML' });
  try {
    const result = await tryTerabox(url);
    if (!result.ok) throw new Error('Terabox API failed');
    await bot.sendVideo(chatId, result.url, {
      caption: `📦 ${bold(result.title || 'Terabox File')}\n━━━━━━━━━━━━━━━━━\n${BOT_NAME}`,
      parse_mode: 'HTML'
    });
    await bot.deleteMessage(chatId, status.message_id).catch(() => {});
  } catch (err) {
    bot.editMessageText(`❌ ${bold('Error:')} ${err.message}`, { chat_id: chatId, message_id: status.message_id, parse_mode: 'HTML' }).catch(() => {});
  }
});

// ================== VC (FREE) ==================
bot.onText(/\/join/, async (msg) => {
  try { await joinVoiceChat(msg.chat.id); bot.sendMessage(msg.chat.id, `✅ ${bold('Joined voice chat!')}`, { parse_mode: 'HTML' }); }
  catch (err) { bot.sendMessage(msg.chat.id, `❌ ${bold('Failed:')} ${err.message}`, { parse_mode: 'HTML' }); }
});
bot.onText(/\/leave/, async (msg) => {
  const ok = await leaveVoiceChat(msg.chat.id);
  bot.sendMessage(msg.chat.id, ok ? `👋 ${bold('Left voice chat.')}` : `⚠️ ${italic('Not in a VC.')}`, { parse_mode: 'HTML' });
});
bot.onText(/\/playvc(?:\s+(.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const query = match[1];
  if (!query) return bot.sendMessage(chatId, `🎵 ${italic('Usage:')} ${mono('/playvc song name')}`, { parse_mode: 'HTML' });
  const status = await bot.sendMessage(chatId, `🎧 ${bold('PREPARING...')}`, { parse_mode: 'HTML' });
  try {
    let ytUrl = query, title = query;
    if (!isYouTubeUrl(query)) {
      const s = await searchYouTube(query);
      if (!s || !s.url) throw new Error('Song not found');
      ytUrl = s.url; title = s.title || query;
    }
    const result = await tryDownload('audio', ytUrl);
    if (!result.ok) throw new Error('All audio APIs failed');
    title = result.title || title;
    await bot.editMessageText(`🎶 ${bold('STREAMING IN VC...')}\n🎵 ${bold(title)}`, { chat_id: chatId, message_id: status.message_id, parse_mode: 'HTML' });
    await streamSong(chatId, result.url);
    bot.sendMessage(chatId, `✅ ${bold('NOW PLAYING')}\n🎵 ${bold(title)}`, { parse_mode: 'HTML' });
  } catch (err) {
    bot.editMessageText(`❌ ${bold('Error:')} ${err.message}`, { chat_id: chatId, message_id: status.message_id, parse_mode: 'HTML' }).catch(() => {});
  }
});

// ================== PTERODACTYL (PREMIUM ONLY) ==================
bot.onText(/\/ptero/, (msg) => {
  if (!premiumGate(msg)) return;
  bot.sendMessage(msg.chat.id, `
╭━━━━━━━━━━━━━━━━━━╮
   ⚡ ${bold('SERVER CONTROL')} ⚡
╰━━━━━━━━━━━━━━━━━━╯

✦ ━━━━━━━ ✦
${BOT_NAME}
  `, {
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [{ text: `▶️ ${bold('Start')}`, callback_data: 'ptero_start' }, { text: `⏹ ${bold('Stop')}`, callback_data: 'ptero_stop' }],
        [{ text: `🔄 ${bold('Restart')}`, callback_data: 'ptero_restart' }, { text: `💀 ${bold('Kill')}`, callback_data: 'ptero_kill' }],
        [{ text: `📊 ${bold('Resources')}`, callback_data: 'ptero_res' }]
      ]
    }
  });
});

bot.onText(/\/(status|server)/, async (msg) => {
  if (!premiumGate(msg)) return;
  try { const r = await getServerResources(); bot.sendMessage(msg.chat.id, formatResources(r), { parse_mode: 'HTML' }); }
  catch (e) { bot.sendMessage(msg.chat.id, `❌ ${bold('Error:')} ${e.message}`, { parse_mode: 'HTML' }); }
});

bot.onText(/\/resources/, async (msg) => {
  if (!premiumGate(msg)) return;
  try { const r = await getServerResources(); bot.sendMessage(msg.chat.id, formatResources(r), { parse_mode: 'HTML' }); }
  catch (e) { bot.sendMessage(msg.chat.id, `❌ ${bold('Error:')} ${e.message}`, { parse_mode: 'HTML' }); }
});

bot.onText(/\/serverinfo/, async (msg) => {
  if (!premiumGate(msg)) return;
  try {
    const i = await getServerInfo();
    bot.sendMessage(msg.chat.id, `
🖥 ${bold('SERVER INFO')}
━━━━━━━━━━━━━━━━━
📛 ${bold('Name')}   : ${boldItalic(i.name)}
🆔 ${bold('UUID')}   : ${mono(i.uuid)}
🧩 ${bold('Node')}   : ${i.node}
🅰️ ${bold('Memory')} : ${mono(i.limits.memory + ' MB')}
    `, { parse_mode: 'HTML' });
  } catch (e) { bot.sendMessage(msg.chat.id, `❌ ${bold('Error:')} ${e.message}`, { parse_mode: 'HTML' }); }
});

bot.onText(/\/startserver/, (m) => { if (premiumGate(m)) doPower(m.chat.id, 'start', 'Server starting...'); });
bot.onText(/\/stopserver/, (m) => { if (premiumGate(m)) doPower(m.chat.id, 'stop', 'Server stopping...'); });
bot.onText(/\/restartserver/, (m) => { if (premiumGate(m)) doPower(m.chat.id, 'restart', 'Server restarting...'); });
bot.onText(/\/killserver/, (m) => { if (premiumGate(m)) doPower(m.chat.id, 'kill', 'Server killed.'); });

// ================== WELCOME / GOODBYE (FREE) ==================
bot.onText(/\/setwelcome (.+)/, (msg, match) => {
  welcomeSettings[msg.chat.id] = { text: match[1], image: WELCOME_IMAGE, enabled: true };
  bot.sendMessage(msg.chat.id, `✅ ${bold('Welcome set!')}`, { parse_mode: 'HTML' });
});
bot.onText(/\/setgoodbye (.+)/, (msg, match) => {
  goodbyeSettings[msg.chat.id] = { text: match[1], image: GOODBYE_IMAGE, enabled: true };
  bot.sendMessage(msg.chat.id, `✅ ${bold('Goodbye set!')}`, { parse_mode: 'HTML' });
});
bot.onText(/\/welcome/, (msg) => {
  const id = msg.chat.id;
  if (!welcomeSettings[id]) welcomeSettings[id] = { text: 'Welcome {name} to {chat}! 🎉', image: WELCOME_IMAGE, enabled: true };
  else welcomeSettings[id].enabled = !welcomeSettings[id].enabled;
  const st = welcomeSettings[id].enabled ? '✅ ON' : '❌ OFF';
  bot.sendMessage(id, `👋 ${bold('WELCOME')} — ${st}`, { parse_mode: 'HTML' });
});
bot.onText(/\/goodbye/, (msg) => {
  const id = msg.chat.id;
  if (!goodbyeSettings[id]) goodbyeSettings[id] = { text: 'Goodbye {name}!', image: GOODBYE_IMAGE, enabled: true };
  else goodbyeSettings[id].enabled = !goodbyeSettings[id].enabled;
  const st = goodbyeSettings[id].enabled ? '✅ ON' : '❌ OFF';
  bot.sendMessage(id, `💔 ${bold('GOODBYE')} — ${st}`, { parse_mode: 'HTML' });
});

bot.on('new_chat_members', async (msg) => {
  const chatId = msg.chat.id;
  const setting = welcomeSettings[chatId] || { image: WELCOME_IMAGE, enabled: true };
  if (setting.enabled === false) return;
  const count = await getMemberCount(chatId);
  const timeStr = prettyTime();
  for (const user of msg.new_chat_members) {
    if (user.is_bot) continue;
    const mention = `<a href="tg://user?id=${user.id}">${user.first_name || 'User'}</a>`;
    const caption = buildWelcomeCaption(mention, msg.chat.title || 'group', count, timeStr);
    try { await bot.sendPhoto(chatId, setting.image || WELCOME_IMAGE, { caption, parse_mode: 'HTML' }); }
    catch { bot.sendMessage(chatId, caption, { parse_mode: 'HTML' }); }
  }
});
bot.on('left_chat_member', async (msg) => {
  const chatId = msg.chat.id;
  const user = msg.left_chat_member;
  if (!user || user.is_bot) return;
  const setting = goodbyeSettings[chatId] || { image: GOODBYE_IMAGE, enabled: true };
  if (setting.enabled === false) return;
  const count = await getMemberCount(chatId);
  const timeStr = prettyTime();
  const mention = `<a href="tg://user?id=${user.id}">${user.first_name || 'User'}</a>`;
  const caption = buildGoodbyeCaption(mention, msg.chat.title || 'group', count, timeStr);
  try { await bot.sendPhoto(chatId, setting.image || GOODBYE_IMAGE, { caption, parse_mode: 'HTML' }); }
  catch { bot.sendMessage(chatId, caption, { parse_mode: 'HTML' }); }
});

bot.onText(/\/testwelcome/, async (msg) => {
  const u = msg.from;
  const count = await getMemberCount(msg.chat.id);
  const caption = buildWelcomeCaption(`<a href="tg://user?id=${u.id}">${u.first_name}</a>`, msg.chat.title || 'group', count, prettyTime());
  try { await bot.sendPhoto(msg.chat.id, WELCOME_IMAGE, { caption, parse_mode: 'HTML' }); }
  catch { bot.sendMessage(msg.chat.id, caption, { parse_mode: 'HTML' }); }
});
bot.onText(/\/testgoodbye/, async (msg) => {
  const u = msg.from;
  const count = await getMemberCount(msg.chat.id);
  const caption = buildGoodbyeCaption(`<a href="tg://user?id=${u.id}">${u.first_name}</a>`, msg.chat.title || 'group', count, prettyTime());
  try { await bot.sendPhoto(msg.chat.id, GOODBYE_IMAGE, { caption, parse_mode: 'HTML' }); }
  catch { bot.sendMessage(msg.chat.id, caption, { parse_mode: 'HTML' }); }
});

// ================== SHORTCUTS (FREE) ==================
bot.onText(/\/skip/, (m) => bot.sendMessage(m.chat.id, `⏭ ${italic('Skipping...')}`));
bot.onText(/\/pause/, (m) => bot.sendMessage(m.chat.id, `⏸ ${italic('Paused.')}`));
bot.onText(/\/resume/, (m) => bot.sendMessage(m.chat.id, `▶️ ${italic('Resumed.')}`));
bot.onText(/\/queue/, (m) => bot.sendMessage(m.chat.id, `📋 ${italic('Queue empty.')}`));
bot.onText(/\/nowplaying/, (m) => bot.sendMessage(m.chat.id, `🎵 ${italic('Nothing playing.')}`));

// ================== CALLBACKS ==================
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;
  const userId = query.from.id;
  const isPrem = isPremium(userId);
  try {
    switch (data) {
      // -------- FREE --------
      case 'cmd_play': bot.sendMessage(chatId, `🎵 ${italic('Use')} ${mono('/play song name')}`, { parse_mode: 'HTML' }); break;
      case 'cmd_skip': bot.sendMessage(chatId, `⏭ ${italic('Skipping...')}`); break;
      case 'cmd_pause': bot.sendMessage(chatId, `⏸ ${italic('Paused.')}`); break;
      case 'cmd_resume': bot.sendMessage(chatId, `▶️ ${italic('Resumed.')}`); break;
      case 'cmd_help': bot.sendMessage(chatId, `📖 ${bold('Total')} ${boldItalic(commands.length + '')} ${bold('commands')}. Use ${mono('/help')}`, { parse_mode: 'HTML' }); break;
      case 'cmd_premlist': bot.sendMessage(chatId, `💎 ${bold('Premium')}: ${mono(premiumUsers.size)}\n${italic('See /premlist')}`, { parse_mode: 'HTML' }); break;
      case 'cmd_myplan': {
        const status = isOwner(userId) ? '👑 OWNER' : isPrem ? '💎 PREMIUM' : '👤 FREE';
        bot.sendMessage(chatId, `👤 ${bold('Your Plan')}: ${boldItalic(status)}`, { parse_mode: 'HTML' });
        break;
      }

      // -------- PREMIUM --------
      case 'cmd_ptero':
        if (!isPrem) { bot.sendMessage(chatId, `💎 ${bold('PREMIUM ONLY')}\nContact: ${DEVELOPER}`, { parse_mode: 'HTML' }); break; }
        bot.sendMessage(chatId, `🎮 ${bold('SERVER CONTROL')}\n${BOT_NAME}`, {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [{ text: `▶️ ${bold('Start')}`, callback_data: 'ptero_start' }, { text: `⏹ ${bold('Stop')}`, callback_data: 'ptero_stop' }],
              [{ text: `🔄 ${bold('Restart')}`, callback_data: 'ptero_restart' }, { text: `💀 ${bold('Kill')}`, callback_data: 'ptero_kill' }],
              [{ text: `📊 ${bold('Resources')}`, callback_data: 'ptero_res' }]
            ]
          }
        });
        break;
      case 'cmd_status':
        if (!isPrem) { bot.sendMessage(chatId, `💎 ${bold('PREMIUM ONLY')}`, { parse_mode: 'HTML' }); break; }
        { const r = await getServerResources(); bot.sendMessage(chatId, formatResources(r), { parse_mode: 'HTML' }); }
        break;
      case 'ptero_start':
      case 'ptero_stop':
      case 'ptero_restart':
      case 'ptero_kill':
      case 'ptero_res':
        if (!isPrem) { bot.sendMessage(chatId, `💎 ${bold('PREMIUM ONLY')}`, { parse_mode: 'HTML' }); break; }
        if (data === 'ptero_res') { const r = await getServerResources(); bot.sendMessage(chatId, formatResources(r), { parse_mode: 'HTML' }); }
        else { const sig = data.replace('ptero_', ''); await doPower(chatId, sig, `Server ${sig}...`); }
        break;

      default: bot.answerCallbackQuery(query.id, { text: '✅' });
    }
  } catch (e) {
    bot.sendMessage(chatId, `❌ ${bold('Error:')} ${e.message}`, { parse_mode: 'HTML' });
  }
  bot.answerCallbackQuery(query.id);
});

// ================== STARTUP ==================
console.log('═══════════════════════════');
console.log('  ' + BOT_NAME);
console.log('═══════════════════════════');
console.log('✅ Bot running');
console.log('💎 Premium users: ' + premiumUsers.size);
console.log('👨‍💻 Developer: ' + DEVELOPER);