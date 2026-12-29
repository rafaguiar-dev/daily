const { app, BrowserWindow, dialog, ipcMain, Tray, Menu, Notification, shell, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const monday = require('./src/monday');
const { mergeDone } = require('./renderer/historico');
const { drawIcon } = require('./src/icon');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {}

const POLL_MS = 2 * 60 * 1000;
const UPDATE_EVERY_MS = 4 * 60 * 60 * 1000;
const APP_ID = 'com.rafaguiar.daily';

let win = null;
let tray = null;
let quitting = false;
let pollTimer = null;
let startHidden = process.argv.includes('--hidden');

const session = { token: null, me: null, slug: null, sources: null, seen: null, last: null, users: {} };

// ---------- arquivos locais (ficam em %APPDATA%\Daily e sobrevivem às atualizações) ----------
const file = (name) => path.join(app.getPath('userData'), name);

const DEFAULTS = { boards: [], allBoards: false, sound: true, autostart: false, remind: true };
function readConfig() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(file('config.json'), 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}
function writeConfig(patch) {
  const cfg = { ...readConfig(), ...patch };
  fs.mkdirSync(path.dirname(file('config.json')), { recursive: true });
  fs.writeFileSync(file('config.json'), JSON.stringify(cfg, null, 2));
  return cfg;
}

function envToken() {
  try {
    const txt = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
    const m = txt.match(/^\s*MONDAY_TOKEN\s*=\s*(.+?)\s*$/m);
    return m ? m[1].replace(/^["']|["']$/g, '') : null;
  } catch {
    return null;
  }
}

const canEncrypt = async () =>
  safeStorage.isAsyncEncryptionAvailable ? await safeStorage.isAsyncEncryptionAvailable() : safeStorage.isEncryptionAvailable();

async function loadToken() {
  try {
    if (fs.existsSync(file('token.bin'))) {
      const buf = fs.readFileSync(file('token.bin'));
      if (!(await canEncrypt())) return buf.toString('utf8');
      if (safeStorage.decryptStringAsync) {
        const r = await safeStorage.decryptStringAsync(buf);
        return typeof r === 'string' ? r : r.result;
      }
      return safeStorage.decryptString(buf);
    }
  } catch {}
  return envToken();
}

async function saveToken(token) {
  let data = Buffer.from(token, 'utf8');
  if (await canEncrypt()) {
    data = safeStorage.encryptStringAsync ? await safeStorage.encryptStringAsync(token) : safeStorage.encryptString(token);
  }
  fs.writeFileSync(file('token.bin'), data);
}

// Antes o app se chamava "Minha Semana": traz o login e os quadros de lá.
// O "Local State" guarda a chave que abre o token, então vai junto. Roda antes do app ficar pronto.
function migrateOldData() {
  const oldDir = path.join(app.getPath('appData'), 'Minha Semana');
  try {
    if (!fs.existsSync(path.join(oldDir, 'token.bin')) || fs.existsSync(file('token.bin'))) return;
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    for (const name of ['Local State', 'token.bin', 'config.json']) {
      const from = path.join(oldDir, name);
      if (fs.existsSync(from)) fs.copyFileSync(from, file(name));
    }
  } catch {}
}

// Depois de uma atualização feita com o app escondido, volta escondido.
function consumeHiddenFlag() {
  try {
    if (fs.existsSync(file('start-hidden'))) {
      fs.rmSync(file('start-hidden'), { force: true });
      startHidden = true;
    }
  } catch {}
}

const trayIcon = (badge = false) => drawIcon(32, badge).resize({ width: 16, height: 16, quality: 'best' });
const send = (ch, data) => win && !win.isDestroyed() && win.webContents.send(ch, data);

// ---------- janela (sem a barra do Windows: os botões ficam no topo do app) ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 760,
    minHeight: 520,
    title: 'Daily',
    frame: false,
    backgroundColor: '#eef1f8',
    icon: drawIcon(64),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('console-message', (e) => {
    const lvl = e.level ?? '';
    if (lvl === 'error' || lvl === 'warning' || lvl >= 2) console.log(`[tela] ${e.message} (${e.sourceId}:${e.lineNumber})`);
  });
  win.webContents.on('preload-error', (_e, p, err) => console.log('[preload]', err));
  win.webContents.on('did-fail-load', (_e, code, desc) => console.log('[load]', code, desc));
  win.once('ready-to-show', () => {
    if (!startHidden) win.show();
  });
  win.on('maximize', () => send('win:state', { max: true }));
  win.on('unmaximize', () => send('win:state', { max: false }));
  // Fechar não sai do app: ele fica na bandeja avisando.
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    const cfg = readConfig();
    if (!cfg.trayTipShown && Notification.isSupported()) {
      writeConfig({ trayTipShown: true });
      new Notification({
        title: 'O Daily continua aqui',
        body: 'Ele fica na bandeja, perto do relógio, e te avisa quando você for marcado. Pra sair de vez: botão direito no ícone > Sair.',
        icon: drawIcon(64),
        silent: true,
      }).show();
    }
  });
  win.on('focus', () => tray?.setImage(trayIcon()));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function quitApp() {
  quitting = true;
  app.quit();
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip('Daily');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Abrir o Daily', click: showWindow },
      { label: 'Atualizar tarefas', click: () => refresh(true) },
      { type: 'separator' },
      { label: 'Sair', click: quitApp },
    ])
  );
  tray.on('click', showWindow);
}

// ---------- avisos ----------
// O aviso do Windows vai sempre mudo; quem toca é o app, com um som suave (se estiver ligado).
function alert({ title, body, onClick }) {
  if (Notification.isSupported()) {
    const n = new Notification({ title, body, icon: drawIcon(64), silent: true });
    n.on('click', onClick || showWindow);
    n.show();
  }
  if (readConfig().sound) send('alert:sound');
  send('alert:show', { title, body });
  if (!win?.isFocused()) tray?.setImage(trayIcon(true));
}

function notifyNew(tasks) {
  const ids = new Set(tasks.map((t) => t.id));
  if (session.seen) {
    const fresh = tasks.filter((t) => !session.seen.has(t.id) && !t.status.isDone);
    if (fresh.length) {
      const t = fresh[0];
      alert({
        title: fresh.length === 1 ? 'Nova tarefa pra você' : `${fresh.length} tarefas novas pra você`,
        body:
          fresh.length === 1
            ? `${t.name}${t.parent ? ' · ' + t.parent.name.split('|')[0].trim() : ''}`
            : fresh.map((f) => f.name).slice(0, 3).join(', '),
      });
    }
  }
  session.seen = ids;
}

// ---------- últimas marcações: o que entrou na sua lista (fica em news.json, vale com o app fechado também) ----------
// known = ids que já estavam na lista; items = as últimas marcações, com seen (a pessoa já clicou).
const NEWS_MAX = 40;
function readNews() {
  try {
    const s = JSON.parse(fs.readFileSync(file('news.json'), 'utf8'));
    return s.me === String(session.me.id) ? s : null;
  } catch {
    return null;
  }
}
function writeNews(s) {
  session.news = s;
  try { fs.writeFileSync(file('news.json'), JSON.stringify(s)); } catch {}
}
function trackNews(tasks, partial) {
  const prev = session.news || readNews();
  const ids = tasks.map((t) => t.id);
  let items = prev?.items || [];
  // primeira vez, ou quadros mudaram: só aprende a lista, sem marcar nada como novo
  if (prev && !session.newsRebase) {
    const known = new Set(prev.known);
    const at = Date.now();
    const fresh = tasks.filter((t) => !known.has(t.id) && !t.status.isDone);
    if (fresh.length) {
      const add = fresh.map((t) => ({
        id: t.id, at, name: t.name, parent: t.parent?.name || '', parentId: t.parent?.id || null,
        board: t.boardName, date: t.date || '', url: t.url, seen: false,
      }));
      const fresh_ = new Set(fresh.map((t) => t.id));
      items = [...add, ...items.filter((x) => !fresh_.has(x.id))].slice(0, NEWS_MAX);
    }
  }
  // concluída ou fora da lista = já não é novidade
  const live = new Map(tasks.map((t) => [t.id, t]));
  items = items.map((x) => (!x.seen && (!live.has(x.id) || live.get(x.id).status.isDone) ? { ...x, seen: true } : x));
  // quadro que falhou nessa busca: guarda os ids antigos também, pra não virarem "novos" na próxima
  const known = partial && prev ? [...new Set([...prev.known, ...ids])] : ids;
  session.newsRebase = false;
  writeNews({ me: String(session.me.id), known, items });
  return items;
}
ipcMain.handle('news:seen', (_e, ids) => {
  const s = session.news || readNews();
  if (!s) return [];
  const want = new Set((ids || []).map(String));
  writeNews({ ...s, items: s.items.map((x) => (want.has(String(x.id)) ? { ...x, seen: true } : x)) });
  if (session.last?.news) session.last.news = session.news.items;
  return session.news.items;
});

// ---------- avisos de mudança: prazo, saiu da demanda, voltou da revisão ----------
// Guarda como cada tarefa estava (em arquivo, pra avisar também o que mudou com o app fechado).
const ownEdits = new Map(); // id -> quando a própria pessoa mudou pelo app (não avisa)
const DONE_LIKE = /revis|finaliz|conclu|aprovad|entregue|feito/i;
const fmtDay = (d) => {
  if (!d) return 'sem prazo';
  const [y, m, dd] = d.split('-').map(Number);
  const dt = new Date(y, m - 1, dd);
  return `${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][dt.getDay()]} ${dd}/${m}`;
};
const shortParent = (t) => (t.parent ? t.parent.name.split('|').map((x) => x.trim()).filter(Boolean).slice(1, 3).join(' · ') : t.boardName);
function readSnap() {
  try {
    const s = JSON.parse(fs.readFileSync(file('snapshot.json'), 'utf8'));
    return s.me === String(session.me.id) ? s.tasks : null;
  } catch {
    return null;
  }
}
async function notifyChanges(tasks) {
  const prev = session.snap || readSnap();
  const now = {};
  for (const t of tasks) {
    now[t.id] = { d: t.date || '', l: t.status.label || '', done: t.status.isDone, n: t.name, p: shortParent(t), b: t.boardId };
  }
  session.snap = now;
  try { fs.writeFileSync(file('snapshot.json'), JSON.stringify({ me: String(session.me.id), tasks: now })); } catch {}
  if (!prev) return;

  const events = [];
  const mine = (id) => Date.now() - (ownEdits.get(id) || 0) < 15 * 60000;
  for (const [id, n] of Object.entries(now)) {
    const o = prev[id];
    if (!o || n.done) continue;
    if (o.d !== n.d && !mine(id)) events.push({ title: `Prazo mudou: ${n.n}`, body: `${fmtDay(o.d)} → ${fmtDay(n.d)} · ${n.p}` });
    if (!mine(id) && n.l !== o.l && (o.done || DONE_LIKE.test(o.l)) && !DONE_LIKE.test(n.l)) {
      events.push({ title: `Voltou pra você: ${n.n}`, body: `${o.l || 'Feito'} → ${n.l || 'sem status'} · ${n.p}` });
    }
  }
  // sumiu da lista: confere no Monday se tiraram você (apagada ou quadro desmarcado não avisa)
  const gone = Object.entries(prev).filter(([id, o]) => !now[id] && !o.done);
  if (gone.length && gone.length <= 60) {
    const col = (b) => session.sources?.find((x) => x.boardId === b)?.peopleCol;
    const ask = gone.map(([id, o]) => ({ id, peopleCol: col(o.b) })).filter((x) => x.peopleCol);
    try {
      const res = await monday.stillMine(session.token, ask, session.me.id);
      for (const x of ask) if (res[x.id] === false) events.push({ title: `Você saiu da demanda: ${prev[x.id].n}`, body: `Tiraram você de responsável · ${prev[x.id].p}` });
    } catch (e) {
      console.log('[saiu]', e.message);
    }
  }
  if (!events.length) return;
  if (events.length > 3) {
    return alert({ title: `${events.length} mudanças nas suas tarefas`, body: events.slice(0, 3).map((e) => e.title).join(' · ') });
  }
  for (const e of events) alert(e);
}

async function checkMentions() {
  const since = readConfig().mentionsSince;
  if (!since) {
    writeConfig({ mentionsSince: Date.now() }); // primeira vez: não avisa o que é antigo
    return;
  }
  const list = await monday.getMentions(session.token, session.me.id, since);
  if (!list.length) return;
  writeConfig({ mentionsSince: list[list.length - 1].at });
  const link = (m) =>
    session.slug && m.boardId && m.itemId
      ? `https://${session.slug}.monday.com/boards/${m.boardId}/pulses/${m.itemId}/posts/${m.updateId}`
      : null;
  const shown = list.slice(-3);
  for (const m of shown) {
    const url = link(m);
    alert({
      title: `${m.who} te marcou${m.itemName ? ' em ' + m.itemName : ''}`,
      body: m.text || 'Abrir no Monday',
      onClick: url ? () => shell.openExternal(url) : showWindow,
    });
  }
}

// Às 18h: se ainda tem tarefa de hoje sem finalizar, lembra de finalizar ou de avisar o gestor.
// Avisa uma vez por dia (e também se o app abrir depois das 18h).
const REMIND_HOUR = 18;
const dayIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let reminding = false;
async function checkEvening() {
  const cfg = readConfig();
  const today = dayIso();
  if (!cfg.remind || reminding || new Date().getHours() < REMIND_HOUR || cfg.remindedOn === today || !session.me) return;
  reminding = true;
  try {
    const data = await refresh(true);
    if (!data?.tasks) return;
    writeConfig({ remindedOn: today });
    const left = data.tasks.filter((t) => t.date === today && !t.status.isDone);
    if (!left.length) return;
    alert({
      title: left.length === 1 ? '1 tarefa de hoje ainda aberta' : `${left.length} tarefas de hoje ainda abertas`,
      body: 'Finalize no Daily ou avise o gestor pra pedir um novo prazo.',
      onClick: () => {
        showWindow();
        send('remind:show');
      },
    });
    send('remind:show');
  } finally {
    reminding = false;
  }
}

// ---------- histórico: caderno das tarefas finalizadas ----------
// Guarda no PC pra o mês antigo não sumir quando a tarefa for arquivada no Monday.
function trackDone(tasks) {
  const me = String(session.me.id);
  let saved = null;
  try { saved = JSON.parse(fs.readFileSync(file('historico.json'), 'utf8')); } catch {}
  const old = saved?.me === me ? saved.done : {};
  const done = mergeDone(old, tasks);
  const txt = JSON.stringify({ me, done });
  if (!saved || txt !== JSON.stringify(saved)) fs.writeFileSync(file('historico.json'), txt);
  return done;
}

// Lê todos os quadros da conta (não só os escolhidos) pro histórico ficar completo. Roda por trás a cada 6 h
// e quando a pessoa abre o histórico; a lista de tarefas da semana não muda.
const HIST_EVERY = 6 * 60 * 60 * 1000;
let histRun = null;
function scanHistory(maxAge = HIST_EVERY) {
  if (histRun) return histRun;
  if (Date.now() - (session.histAt || 0) < maxAge) return Promise.resolve({ ok: true, done: session.last?.done });
  const me = session.me.id;
  histRun = (async () => {
    try {
      const { tasks, errors } = await monday.fetchAllDone(session.token, me);
      if (session.me?.id !== me) return { ok: false }; // trocou de conta no meio
      if (errors.length) console.log('[histórico]', errors.join(' | '));
      session.histAt = Date.now();
      const done = trackDone(tasks);
      if (session.last) session.last.done = done;
      send('history:updated', done);
      return { ok: true, done, partial: errors.length };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      histRun = null;
    }
  })();
  return histRun;
}

// ---------- dados ----------
async function ensureLogin() {
  if (session.me) return true;
  session.token = await loadToken();
  if (!session.token) return false;
  try {
    session.me = await monday.getMe(session.token);
    session.slug = session.me.account?.slug || null;
    return true;
  } catch (e) {
    if (e.code === 'AUTH') session.token = null;
    throw e;
  }
}

async function loadTasks() {
  const cfg = readConfig();
  // "Todos os quadros": pega a lista a cada busca, pra quadro novo (ex.: de afiliados) entrar sozinho.
  // Quadro com "inativo" no nome fica de fora (é antigo e pesado).
  const boardIds = cfg.allBoards
    ? (await monday.listBoards(session.token)).filter((b) => !/inativ/i.test(b.name)).map((b) => String(b.id))
    : cfg.boards;
  if (!boardIds.length) return { tasks: [], options: {}, errors: [], needBoards: true };
  const key = [...boardIds].sort().join(',');
  if (!session.sources || session.sourcesKey !== key) {
    if (session.sources) { session.seen = null; session.newsRebase = true; } // quadro novo: não apita pelas tarefas antigas dele
    session.sources = await monday.buildSources(session.token, boardIds);
    session.sourcesKey = key;
  }

  const tasks = [];
  const errors = [];
  const options = {};
  const queue = [...session.sources];
  const worker = async () => {
    while (queue.length) {
      const src = queue.shift();
      options[src.boardId] = src.options;
      try {
        tasks.push(...(await monday.fetchMine(session.token, src, session.me.id, session.slug)));
      } catch (e) {
        if (e.code === 'AUTH') throw e;
        errors.push(`${src.boardName}: ${e.message}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);

  // nome e foto de quem aparece nas tarefas (guarda pra não buscar de novo)
  const ids = [...new Set(tasks.flatMap((t) => [...t.owners, ...t.reviewers]))];
  const missing = ids.filter((id) => !session.users[id]);
  if (missing.length) {
    try {
      Object.assign(session.users, await monday.getUsers(session.token, missing));
    } catch (e) {
      errors.push(`Fotos: ${e.message}`);
    }
  }
  const people = Object.fromEntries(ids.filter((id) => session.users[id]).map((id) => [id, session.users[id]]));
  return { tasks, options, errors, people };
}

let running = null;
async function refresh(push = false) {
  if (running) return running;
  running = (async () => {
    try {
      if (!(await ensureLogin())) return { loggedIn: false };
      const data = await loadTasks();
      notifyNew(data.tasks);
      let news = [];
      let done = {};
      try {
        done = trackDone(data.tasks);
      } catch (e) {
        console.log('[histórico]', e.message);
      }
      if (!data.needBoards) {
        try {
          news = trackNews(data.tasks, data.errors?.length > 0);
        } catch (e) {
          console.log('[marcações]', e.message);
        }
        try {
          await notifyChanges(data.tasks);
        } catch (e) {
          console.log('[mudanças]', e.message);
        }
      }
      try {
        await checkMentions();
      } catch (e) {
        console.log('[menções]', e.message);
      }
      session.last = {
        loggedIn: true,
        me: { id: session.me.id, name: session.me.name, photo: session.me.photo_thumb_small },
        ...data,
        news,
        done,
        updatedAt: Date.now(),
      };
      if (push) send('tasks:updated', session.last);
      setTimeout(() => checkEvening().catch(() => {}), 0);
      setTimeout(() => session.me && scanHistory(), 3000);
      return session.last;
    } catch (e) {
      const out = { loggedIn: Boolean(session.me), error: e.message, auth: e.code === 'AUTH' };
      if (push) send('tasks:updated', out);
      return out;
    } finally {
      running = null;
    }
  })();
  return running;
}

// ---------- atualização automática pelo GitHub ----------
let upd = { state: app.isPackaged && autoUpdater ? 'idle' : 'dev' };
let startupCheck = true;
const setUpd = (s) => {
  upd = { ...upd, ...s };
  send('update:state', upd);
};

function installNow() {
  setUpd({ state: 'installing' });
  try {
    // Volta escondido só se estava escondido de propósito (aberto com o Windows ou na bandeja).
    // Na abertura a janela ainda pode não ter aparecido, então ali vale como o app foi aberto.
    const hidden = upd.atStart ? startHidden : Boolean(win && !win.isVisible());
    if (hidden) fs.writeFileSync(file('start-hidden'), '1');
  } catch {}
  setTimeout(() => {
    quitting = true;
    autoUpdater.quitAndInstall(true, true); // instala quieto e abre de novo
  }, 900);
}

function setupUpdater() {
  if (upd.state === 'dev') return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => setUpd({ state: 'checking' }));
  autoUpdater.on('update-not-available', () => {
    startupCheck = false;
    setUpd({ state: 'none' });
  });
  autoUpdater.on('update-available', (info) => setUpd({ state: 'downloading', version: info.version, percent: 0, atStart: startupCheck }));
  autoUpdater.on('download-progress', (p) => setUpd({ percent: Math.round(p.percent || 0) }));
  autoUpdater.on('error', (e) => {
    startupCheck = false;
    console.log('[atualização]', e?.message);
    setUpd({ state: 'error' });
  });
  autoUpdater.on('update-downloaded', (info) => {
    // Na abertura (ou com o app escondido) já instala. Com você usando, pergunta antes.
    if (upd.atStart || !win?.isVisible()) return installNow();
    setUpd({ state: 'ready', version: info.version });
  });
  autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(() => (startupCheck = false), 60 * 1000);
  setInterval(() => {
    if (['idle', 'none', 'error'].includes(upd.state)) autoUpdater.checkForUpdates().catch(() => {});
  }, UPDATE_EVERY_MS);
}

// ---------- canais com a tela ----------
ipcMain.handle('tasks:get', () => refresh(false));

ipcMain.handle('auth:login', async (_e, token) => {
  token = String(token || '').trim();
  try {
    const me = await monday.getMe(token);
    await saveToken(token);
    Object.assign(session, { token, me, slug: me.account?.slug || null, sources: null, seen: null, snap: null, news: null, histAt: 0 });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.code === 'AUTH' ? 'Esse token não funcionou. Confere se copiou inteiro.' : e.message };
  }
});

ipcMain.handle('auth:logout', () => {
  try {
    fs.rmSync(file('token.bin'), { force: true });
  } catch {}
  Object.assign(session, { token: null, me: null, slug: null, sources: null, seen: null, last: null, users: {}, snap: null, news: null, histAt: 0 });
  return { ok: true };
});

ipcMain.handle('boards:list', async () => {
  if (!(await ensureLogin())) return { boards: [], selected: [] };
  const cfg = readConfig();
  return { boards: await monday.listBoards(session.token), selected: cfg.boards, all: cfg.allBoards };
});

ipcMain.handle('boards:save', (_e, ids, all = false) => {
  writeConfig({ boards: ids.map(String), allBoards: Boolean(all) });
  session.sources = null;
  session.seen = null;
  session.newsRebase = true;
  return { ok: true };
});

ipcMain.handle('tasks:setStatus', async (_e, { boardId, itemId, columnId, index }) => {
  ownEdits.set(String(itemId), Date.now());
  try {
    await monday.setStatus(session.token, boardId, itemId, columnId, index);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// Concluir: status + tempo do bloco + link, numa gravação só.
ipcMain.handle('tasks:finish', async (_e, { boardId, itemId, statusCol, index, timeCol, seconds, linkCol, url, linkText }) => {
  ownEdits.set(String(itemId), Date.now());
  const values = {};
  if (statusCol) values[statusCol] = { index: Number(index) };
  if (timeCol && Number.isFinite(seconds) && seconds > 0) values[timeCol] = String(Math.round(seconds));
  if (linkCol && /^https?:\/\//i.test(url || '')) values[linkCol] = { url, text: String(linkText || url).slice(0, 100) };
  try {
    await monday.updateColumns(session.token, boardId, itemId, values);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// ---------- Gestão: a esteira do time ----------
// Quadros da esteira: os escolhidos na aba Gestão; se nenhum, os mesmos das tarefas.
const gestaoBoards = (cfg = readConfig()) => (cfg.gestaoBoards?.length ? cfg.gestaoBoards : cfg.boards).map(String);
let esteiraRun = null;
ipcMain.handle('gestao:get', async () => {
  if (esteiraRun) return esteiraRun;
  esteiraRun = (async () => {
    try {
      if (!(await ensureLogin())) return { loggedIn: false };
      const ids = gestaoBoards();
      if (!ids.length) return { needBoards: true, demands: [], people: {} };
      const { demands, errors } = await monday.fetchEsteira(session.token, ids, session.slug);
      const ppl = [...new Set(demands.flatMap((d) => Object.values(d.stages).flat().flatMap((s) => s.owners)))];
      const missing = ppl.filter((id) => !session.users[id]);
      if (missing.length) {
        try {
          Object.assign(session.users, await monday.getUsers(session.token, missing));
        } catch {}
      }
      const people = Object.fromEntries(ppl.filter((id) => session.users[id]).map((id) => [id, session.users[id]]));
      return { demands, errors, people, me: session.me?.id, updatedAt: Date.now() };
    } catch (e) {
      return { error: e.message, auth: e.code === 'AUTH' };
    } finally {
      esteiraRun = null;
    }
  })();
  return esteiraRun;
});

ipcMain.handle('gestao:boards', async () => {
  if (!(await ensureLogin())) return { boards: [], selected: [] };
  return { boards: await monday.listBoards(session.token), selected: gestaoBoards() };
});
ipcMain.handle('gestao:saveBoards', (_e, ids) => {
  writeConfig({ gestaoBoards: (ids || []).map(String) });
  return { ok: true };
});

// histórico: ler tudo de novo ao abrir (se faz mais de 10 min) e salvar a imagem
ipcMain.handle('history:scan', async () => {
  if (!(await ensureLogin())) return { ok: false };
  return scanHistory(10 * 60000);
});
ipcMain.handle('history:save', async (_e, dataUrl, name) => {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { ok: false, error: 'Imagem inválida' };
  const safe = String(name || 'Meu histórico').replace(/[\\/:*?"<>|]/g, '').slice(0, 80);
  const r = await dialog.showSaveDialog(win, { title: 'Salvar histórico', defaultPath: path.join(app.getPath('downloads'), `${safe}.png`), filters: [{ name: 'Imagem PNG', extensions: ['png'] }] });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  try {
    fs.writeFileSync(r.filePath, Buffer.from(m[1], 'base64'));
    shell.showItemInFolder(r.filePath);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// sugestão: no máximo 1 a cada 10 minutos (contra trolagem)
const SUGGEST_GAP = 10 * 60000;
ipcMain.handle('suggest:send', async (_e, text) => {
  const txt = String(text || '').trim().slice(0, 2000);
  if (txt.length < 5) return { ok: false, error: 'Escreve um pouco mais.' };
  const last = readConfig().lastSuggestionAt || 0;
  const left = last + SUGGEST_GAP - Date.now();
  if (left > 0) return { ok: false, wait: Math.ceil(left / 60000), error: `Espera ${Math.ceil(left / 60000)} min pra mandar outra.` };
  if (!(await ensureLogin())) return { ok: false, error: 'Entre na sua conta primeiro.' };
  try {
    const r = await monday.sendSuggestion(session.token, txt, session.me.name, app.getVersion());
    writeConfig({ lastSuggestionAt: Date.now() });
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
ipcMain.handle('suggest:wait', () => Math.max(0, Math.ceil(((readConfig().lastSuggestionAt || 0) + SUGGEST_GAP - Date.now()) / 60000)));

ipcMain.handle('open:url', (_e, url) => {
  if (/^https:\/\//i.test(String(url))) shell.openExternal(url);
});

// janela
ipcMain.handle('win:min', () => win?.minimize());
ipcMain.handle('win:max', () => (win?.isMaximized() ? win.unmaximize() : win?.maximize()));
ipcMain.handle('win:close', () => win?.close());
ipcMain.handle('win:state', () => ({ max: Boolean(win?.isMaximized()) }));

// preferências do app
ipcMain.handle('prefs:get', () => {
  const cfg = readConfig();
  return { sound: cfg.sound, autostart: cfg.autostart, remind: cfg.remind, version: app.getVersion(), packaged: app.isPackaged };
});
ipcMain.handle('prefs:set', (_e, patch) => {
  const clean = {};
  if (typeof patch?.sound === 'boolean') clean.sound = patch.sound;
  if (typeof patch?.remind === 'boolean') clean.remind = patch.remind;
  if (typeof patch?.autostart === 'boolean') {
    clean.autostart = patch.autostart;
    if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: patch.autostart, args: ['--hidden'] });
  }
  const cfg = writeConfig(clean);
  return { sound: cfg.sound, autostart: cfg.autostart, remind: cfg.remind };
});

// atualização
ipcMain.handle('update:get', () => upd);
ipcMain.handle('update:check', async () => {
  if (upd.state === 'dev') return upd;
  try {
    await autoUpdater.checkForUpdates();
  } catch {}
  return upd;
});
ipcMain.handle('update:install', () => {
  if (upd.state === 'ready') installNow();
});

// ---------- início ----------
migrateOldData();

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    app.setAppUserModelId(app.isPackaged ? APP_ID : process.execPath);
    consumeHiddenFlag();
    createWindow();
    createTray();
    setupUpdater();
    pollTimer = setInterval(() => refresh(true), POLL_MS);
    setInterval(() => checkEvening().catch(() => {}), 60 * 1000);
  });
  app.on('before-quit', () => {
    quitting = true;
    clearInterval(pollTimer);
  });
  app.on('window-all-closed', (e) => e.preventDefault());
}
