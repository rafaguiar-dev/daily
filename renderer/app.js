const $ = (s, el = document) => el.querySelector(s);

// ---------- aparência (estilo, tema e cor) ----------
const PREFS_KEYS = { style: ['suave', 'vidro'], theme: ['light', 'dark'], color: ['azul', 'rosa', 'verde', 'laranja'] };
function applyPrefs() {
  for (const [k, ok] of Object.entries(PREFS_KEYS)) {
    const v = localStorage.getItem('pref.' + k);
    document.documentElement.dataset[k] = ok.includes(v) ? v : ok[0];
  }
  document.querySelectorAll('#styleSeg button').forEach((b) => b.classList.toggle('on', b.dataset.style === document.documentElement.dataset.style));
  document.querySelectorAll('#themeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.theme === document.documentElement.dataset.theme));
  document.querySelectorAll('#colorSwatches button').forEach((b) => b.classList.toggle('on', b.dataset.color === document.documentElement.dataset.color));
}
function setPref(k, v) {
  localStorage.setItem('pref.' + k, v);
  applyPrefs();
}
applyPrefs();
const mon = window.api;

const ICON = {
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20v-6M12 20V5M19 20v-9"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>',
};

const state = {
  me: null,
  tasks: [],
  options: {},
  people: {},
  errors: [],
  updatedAt: null,
  weekOffset: 0,
  filter: null, // null | 'late' | 'YYYY-MM-DD'
  groupBy: localStorage.getItem('groupBy') || 'tarefa',
  hideDone: localStorage.getItem('hideDone') !== '0',
  search: '',
  closed: new Set(JSON.parse(localStorage.getItem('closed') || '[]')),
  loading: false,
  selecting: false, // modo de selecionar várias
  sel: new Set(),
  lastSel: null,
  done: {}, // histórico: { id: [quando ficou feita, segundos] }
  news: [], // últimas marcações: [{id, at, name, parent, board, date, url, seen}]
};

// ---------- datas ----------
const DOW = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const DOW_LONG = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const LATE_DAYS = 14;
const AHEAD_DAYS = 7; // na semana atual, mostra também o que vence nos próximos 7 dias (ex.: segunda que vem)
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dowIdx = (d) => (d.getDay() + 6) % 7;
const weekStart = (off) => addDays(today0(), -dowIdx(today0()) + off * 7);
const daysBetween = (a, b) => Math.round((b - a) / 86400000);

function dueInfo(t) {
  if (!t.date) return { txt: 'Sem prazo', cls: t.status.isDone ? '' : 'nodate' };
  const d = parse(t.date);
  const diff = daysBetween(today0(), d);
  if (diff < 0 && !t.status.isDone) return { txt: `Atrasada · ${-diff}d`, cls: 'late' };
  if (diff === 0) return { txt: 'Hoje', cls: 'today' };
  if (diff === 1) return { txt: 'Amanhã', cls: '' };
  return { txt: `${DOW[dowIdx(d)].toLowerCase()} ${d.getDate()}`, cls: '' };
}
// "A iniciar" / "Aguardando": o círculo primeiro leva pra "Em andamento"
const isStart = (t) => !t.status.isDone && (!t.status.label || /iniciar|^aguardando$/i.test(t.status.label.trim()));
const isDoing = (t) => !t.status.isDone && /progresso|andamento/i.test(t.status.label || '');
const progressOpt = (t) => {
  const o = state.options[t.boardId] || [];
  return o.find((x) => /^em (progresso|andamento)$/i.test(x.label.trim())) || o.find((x) => !x.isDone && /progresso|andamento/i.test(x.label)) || null;
};
const isLate = (t) => t.date && !t.status.isDone && t.date < iso(today0());
const isNoDate = (t) => !t.date && !t.status.isDone;

// ---------- perfil: cada área tem seu jeito ----------
// ADS: os hooks do mesmo AD viram uma tarefa só (com H1, H2, H3) e concluir não pede o tempo editado.
const PROFILES = { 'ia-vsl': 'IA Creator · VSL', 'ia-ads': 'IA Creator · ADS', 'ed-vsl': 'Editor · VSL', 'ed-ads': 'Editor · ADS' };
const profile = () => { const p = localStorage.getItem('profile'); return PROFILES[p] ? p : ''; };
const isAds = () => profile().endsWith('-ads');
const askTime = (t) => Boolean(t.timeCol) && !isAds();

// "[ADS] Gerar IA: AD_01_H2_TM" -> AD "[ADS] Gerar IA: AD_01_TM", hook 2
const HOOK_RE = /(\bAD[_\s-]*0*\d+)[_\s-]+H0*(\d{1,2})(?![0-9])/i;
const hookOf = (t) => {
  const m = t.name.match(HOOK_RE);
  return m ? { n: Number(m[2]), key: `hk:${t.parent?.id || 'b' + t.boardId}:${t.name.replace(HOOK_RE, '$1')}` } : null;
};
state.hookGroups = new Map();
// junta os hooks do mesmo AD (só no perfil ADS). O AD aparece se algum hook dele estiver na lista,
// e mostra todos os hooks dele (feitos também), pra marcar H1, H2 e H3.
function withHooks(items) {
  if (!isAds()) return items;
  const out = [];
  const seen = new Set();
  for (const t of items) {
    const h = hookOf(t);
    if (!h) { out.push(t); continue; }
    if (seen.has(h.key)) continue;
    seen.add(h.key);
    const hooks = state.tasks.map((x) => ({ t: x, h: hookOf(x) })).filter((x) => x.h?.key === h.key).sort((a, b) => a.h.n - b.h.n);
    if (hooks.length < 2) { out.push(t); continue; }
    const g = { hookGroup: true, id: h.key, name: t.name.replace(HOOK_RE, '$1'), hooks: hooks.map((x) => ({ n: x.h.n, t: x.t })) };
    g.tasks = g.hooks.map((x) => x.t);
    g.date = g.tasks.filter((x) => !x.status.isDone).map((x) => x.date).filter(Boolean).sort()[0] || t.date;
    state.hookGroups.set(g.id, g);
    out.push(g);
  }
  return out;
}
// ids de tarefa por trás de uma linha (o AD agrupado vale pelos hooks que faltam)
function rowTaskIds(id) {
  const g = state.hookGroups.get(id);
  if (!g) return [id];
  const pend = g.tasks.filter((t) => !t.status.isDone);
  return (pend.length ? pend : g.tasks).map((t) => t.id);
}

// ---------- marcações novas: selo "Novo" até a pessoa clicar ----------
let newSet = new Set();
const calcNew = () => (newSet = new Set(state.news.filter((x) => !x.seen && findTask(x.id)).map((x) => String(x.id))));
const newIn = (ids) => ids.map(String).filter((id) => newSet.has(id));
const NEW_TAG = '<span class="new-tag">Novo</span>';

// ---------- utilidades ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const natural = (a, b) => a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' });

let toastTimer;
function toast(msg, bad = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast show${bad ? ' bad' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = 'toast'), 2600);
}

// "Funil 2 | Produto | Vídeo de vendas v3 | BR | Loja" -> partes mais fáceis de ler
function splitParent(name) {
  const parts = name.split('|').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 3) return { funnel: parts[0], title: parts[1], sub: parts[2], tags: parts.slice(3) };
  if (parts.length === 2) return { funnel: '', title: parts[0], sub: parts[1], tags: [] };
  return { funnel: '', title: name, sub: '', tags: [] };
}
// "Gerar IA: Lead 1" -> prefixo apagadinho + nome
function splitName(name) {
  const m = name.match(/^([^:]{2,24}):\s*(.+)$/);
  return m ? { pre: m[1], main: m[2] } : { pre: '', main: name };
}

// ---------- fotos das pessoas ----------
function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}
function hue(name) {
  let h = 0;
  for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
function avatarHTML(p, title) {
  const name = p?.name || 'Sem nome';
  const tip = esc(title ? `${title}: ${name}` : name);
  return p?.photo
    ? `<img class="av" src="${esc(p.photo)}" alt="" title="${tip}" data-name="${esc(name)}">`
    : `<span class="av ini" style="--h:${hue(name)}" title="${tip}">${esc(initials(name))}</span>`;
}
function stackHTML(ids, title) {
  if (!ids?.length) return '';
  const show = ids.slice(0, 3).map((id) => avatarHTML(state.people[id] || { name: 'Pessoa' }, title)).join('');
  const more = ids.length > 3 ? `<span class="av more" title="${esc(ids.slice(3).map((id) => state.people[id]?.name || '').join(', '))}">+${ids.length - 3}</span>` : '';
  return `<span class="stack">${show}${more}</span>`;
}

// ---------- o que aparece ----------
const weekEnd = () => iso(addDays(weekStart(state.weekOffset), 6));
const aheadEnd = () => iso(addDays(today0(), AHEAD_DAYS));
const isNext = (t) => state.weekOffset === 0 && t.date && t.date > weekEnd();

function weekTasks() {
  const s = iso(weekStart(state.weekOffset));
  const e = iso(addDays(weekStart(state.weekOffset), 6));
  return state.tasks.filter((t) => {
    if (t.date && t.date >= s && t.date <= e) return true;
    if (state.weekOffset === 0 && isNoDate(t)) return true; // marcada em você e sem prazo: sempre aparece
    if (state.weekOffset === 0 && t.date && t.date > e && t.date <= aheadEnd()) return true;
    // atrasadas: só as de até 14 dias atrás (as mais velhas costumam ser lixo esquecido)
    return state.weekOffset === 0 && t.date && t.date < s && t.date >= iso(addDays(today0(), -LATE_DAYS)) && !t.status.isDone;
  });
}

function visibleTasks() {
  const q = state.search.trim().toLowerCase();
  return weekTasks().filter((t) => {
    if (state.hideDone && t.status.isDone) return false;
    if (state.filter === 'late' && !isLate(t)) return false;
    if (state.filter === 'next' && !isNext(t)) return false;
    if (state.filter === 'nodate' && !isNoDate(t)) return false;
    if (state.filter && !['late', 'next', 'nodate'].includes(state.filter) && t.date !== state.filter) return false;
    if (q && !`${t.name} ${t.parent?.name || ''} ${t.boardName}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

// ---------- desenho ----------
function renderHeader() {
  const s = weekStart(state.weekOffset);
  const e = addDays(s, 6);
  const same = s.getMonth() === e.getMonth();
  $('#range').textContent = same
    ? `${s.getDate()}–${e.getDate()} de ${MES[s.getMonth()]}`
    : `${s.getDate()} ${MES[s.getMonth()]} – ${e.getDate()} ${MES[e.getMonth()]}`;
  $('#thisWeek').hidden = state.weekOffset === 0;
  if (state.me) {
    $('#userChip').innerHTML = `${avatarHTML({ name: state.me.name, photo: state.me.photo }, '')}<span>${esc(state.me.name)}</span>`;
    $('#userChip').hidden = false;
  }
  renderUpdated();
  renderMonth();
  $('#groupSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.g === state.groupBy));
  $('#hideDone').checked = state.hideDone;

  const chip = $('#filterChip');
  if (!state.filter) chip.innerHTML = '';
  else {
    const label = state.filter === 'late' ? 'Atrasadas' : state.filter === 'next' ? 'Semana que vem' : state.filter === 'nodate' ? 'Sem prazo' : (() => { const d = parse(state.filter); return `${DOW_LONG[dowIdx(d)]}, ${d.getDate()}`; })();
    chip.innerHTML = `<span class="chip">${esc(label)}<button data-act="clear" title="Tirar filtro">×</button></span>`;
  }
}

// ---------- resumo do mês e histórico ----------
const hm = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const dec = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const nTasks = (n) => `${dec(n)} ${n === 1 ? 'tarefa' : 'tarefas'}`;
const MES_LONG = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
// o caderno guardado + o que acabou de mudar na tela
const history = () => Historico.monthly(Historico.mergeDone(state.done, state.tasks));

// resumo do mês atual, no topo: clicando abre o histórico
function renderMonth() {
  const el = $('#monthStat');
  el.hidden = !state.updatedAt;
  if (el.hidden) return;
  const m = history().months.at(-1);
  const showTime = m.secs > 0 && !isAds();
  el.innerHTML = `<span class="ms-m">${MES[m.month]}</span><span class="ms-x"><b>${m.n}</b> ${m.n === 1 ? 'feita' : 'feitas'}<i></i>${
    showTime ? `<b>${hm(m.secs)}</b> editado<i></i>` : ''}</span>média <b>${showTime ? hm(m.avgSecs) : nTasks(m.avgN)}</b> por dia${ICON.chart}`;
  const d = showTime ? m.timeDays : m.days;
  el.title = `Ver o histórico dos últimos 12 meses\n${MES_LONG[m.month]}: média de ${d} ${d === 1 ? 'dia útil' : 'dias úteis'} até hoje, sem fim de semana e feriado.`;
  if (!$('#hist').hidden) renderHist();
}

// tudo que a tela e a imagem baixada precisam, já em texto
function histModel() {
  const H = history();
  // quem é de ADS não registra tempo: aí a conta é só por tarefas
  const hasTime = H.time.secs > 0 && !isAds();
  const byTime = hasTime && localStorage.getItem('histBy') !== 'n';
  const T = byTime ? H.time : H.tasks;
  const val = (m) => (byTime ? m.avgSecs : m.avgN);
  const txt = (v) => (byTime ? hm(v) : dec(v));
  const from = H.months.findIndex((m) => m.n > 0);
  const list = from < 0 ? [] : H.months.slice(from).reverse(); // antes do primeiro registro a pessoa não estava
  const max = Math.max(...list.map(val), 1e-9);
  const oneYear = new Set(list.map((m) => m.year)).size < 2;
  const name = (m) => MES_LONG[m.month] + (oneYear ? '' : ` ${String(m.year).slice(2)}`);
  const rows = list.map((m) => {
    const has = (byTime ? m.secs : m.n) > 0;
    const d = byTime ? m.timeDays : m.days;
    return { name: name(m), year: m.year, current: m.current, has, pct: (val(m) / max) * 100, avg: has ? txt(val(m)) : '–', n: String(m.n), time: m.secs ? hm(m.secs) : '–', v: val(m),
      tip: has ? `${name(m)}: ${byTime ? hm(m.secs) : nTasks(m.n)} em ${d} ${d === 1 ? 'dia útil' : 'dias úteis'} = ${txt(val(m))} por dia` : `${name(m)}: ${m.n ? 'sem tempo anotado no Monday' : 'nada registrado'}, fica fora da média` };
  });
  const best = rows.filter((r) => r.has).sort((a, b) => b.v - a.v)[0];
  return { hasTime, byTime, rows, best, T, tasks: H.tasks.n, total: hm(H.time.secs), avg: byTime ? hm(T.avg) : nTasks(T.avg), avgPct: (T.avg / max) * 100, out: rows.filter((r) => !r.has).length };
}

const hist = { reading: false, error: '' };
function renderHist() {
  const M = histModel();
  const { T, byTime, best } = M;
  const row = (r) => `<li class="${r.has ? '' : 'none'}" title="${esc(r.tip)}">
      <span class="hm">${r.name}${r.current ? '<small>até hoje</small>' : ''}</span>
      <span class="hb">${r.has ? `<i style="width:${Math.max(1.5, r.pct)}%"></i>` : ''}<u style="left:${M.avgPct}%"></u></span>
      <b>${r.avg}</b><span>${r.n}</span>${M.hasTime ? `<span>${r.time}</span>` : ''}
    </li>`;
  $('#hist').innerHTML = `
    <button class="sel-x hist-x" data-hist="close" title="Fechar (Esc)">×</button>
    <div class="modal-head"><small class="muted">Seu histórico · últimos 12 meses</small>
      <h2 id="histTitle">${T.months ? `${byTime ? 'Você edita' : 'Você finaliza'} <em>${M.avg}</em> por dia, em média` : 'Ainda não tem nada pra mostrar'}</h2></div>
    ${T.months ? `<div class="hist-sum">
      <span><b>${M.tasks}</b><small>tarefas feitas</small></span>
      ${M.hasTime ? `<span><b>${M.total}</b><small>editado no total</small></span>` : ''}
      <span><b>${best.name}</b><small>melhor mês, ${best.avg} por dia</small></span>
      ${M.hasTime ? `<div class="seg"><button data-hist="t" class="${byTime ? 'on' : ''}">Tempo</button><button data-hist="n" class="${byTime ? '' : 'on'}">Tarefas</button></div>` : ''}
    </div>
    <div class="hist-t ${M.hasTime ? '' : 'nt'}">
      <div class="hist-h"><span>Mês</span><span></span><span>Média/dia</span><span>Feitas</span>${M.hasTime ? '<span>Editado</span>' : ''}</div>
      <ul>${M.rows.map(row).join('')}</ul>
    </div>
    <p class="muted tiny">${M.out ? (byTime ? 'Os meses em cinza não têm tempo anotado em nenhum quadro do Monday, então ficam fora da média de tempo. Em "Tarefas" eles contam. ' : 'Os meses em cinza não têm nada registrado e ficam fora da média. ') : ''}A linha fina marca a sua média, em dias úteis.</p>
    <div class="modal-foot"><small class="muted tiny">${hist.reading ? 'Lendo todos os quadros, inclusive os antigos…' : hist.error ? `Não deu pra ler todos os quadros agora: ${esc(hist.error)}` : 'Conta todos os quadros do Monday, inclusive os antigos.'}</small><div class="spacer"></div>
      <button class="btn primary small" data-hist="save" ${hist.reading ? 'disabled' : ''}>Baixar imagem</button></div>`
    : `<p class="muted">${hist.reading ? 'Lendo todos os quadros do Monday…' : 'Quando você finalizar tarefas, os meses aparecem aqui.'}</p>`}`;
}
async function openHist() {
  hist.reading = true;
  hist.error = '';
  renderHist();
  $('#histShade').hidden = false;
  $('#hist').hidden = false;
  let r;
  try { r = await mon.scanHistory(); } catch (e) { r = { ok: false, error: e.message }; }
  hist.reading = false;
  if (r?.done) state.done = r.done;
  hist.error = r?.ok ? (r.partial ? `${r.partial} ${r.partial === 1 ? 'quadro falhou' : 'quadros falharam'}` : '') : r?.error || 'tente de novo';
  renderMonth();
}
function closeHist() { $('#histShade').hidden = true; $('#hist').hidden = true; }

// desenha o histórico numa imagem (pra guardar ou pôr no portfólio). Só números: nada de nome de demanda ou empresa.
function histImage() {
  const M = histModel();
  const rows = M.rows.filter((r) => r.has);
  const W = 1200;
  const X = 80;
  const top = 410;
  const rh = 62;
  const Hh = top + rows.length * rh + 110;
  const cv = document.createElement('canvas');
  cv.width = W * 2;
  cv.height = Hh * 2;
  const g = cv.getContext('2d');
  g.scale(2, 2);
  const css = getComputedStyle(document.documentElement);
  const c = (n) => css.getPropertyValue(n).trim();
  const font = css.fontFamily;
  const text = (s, x, y, size, color, weight = 400, align = 'left') => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); return g.measureText(s).width; };
  g.fillStyle = c('--surface');
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = c('--acc');
  g.fillRect(0, 0, W, 10);
  text(state.me?.name || '', X, 92, 26, c('--text'), 600);
  const period = (rows.length > 1 ? `${rows.at(-1).name} a ${rows[0].name.toLowerCase()}` : rows[0].name) + (/\d/.test(rows[0].name) ? '' : ` de ${rows[0].year}`);
  text(period, W - X, 92, 22, c('--muted'), 400, 'right');
  const w = text(M.avg, X, 190, 72, c('--acc'), 700);
  text(M.byTime ? 'editados por dia, em média' : 'por dia, em média', X + w + 20, 190, 30, c('--text'), 600);
  // só os meses que aparecem na imagem, pra bater com o período escrito em cima
  const sums = [[String(rows.reduce((a, r) => a + Number(r.n), 0)), 'tarefas feitas'], ...(M.hasTime ? [[M.total, 'editado no total']] : []), [M.best.name, `melhor mês, ${M.best.avg} por dia`]];
  sums.forEach(([a, b], i) => { text(a, X + i * 300, 272, 34, c('--text'), 700); text(b, X + i * 300, 302, 20, c('--muted')); });
  const bx = 270;
  const bw = M.hasTime ? 470 : 610;
  const cols = M.hasTime ? [870, 985, W - X] : [1000, W - X];
  ['Média/dia', 'Feitas', ...(M.hasTime ? ['Editado'] : [])].forEach((s, i) => text(s, cols[i], top - 32, 18, c('--muted'), 400, 'right'));
  rows.forEach((r, i) => {
    const y = top + i * rh + rh / 2;
    text(r.name, X, y + 8, 23, c('--text'));
    g.fillStyle = c('--acc');
    g.beginPath();
    g.roundRect(bx, y - 11, Math.max(4, (bw * r.pct) / 100), 22, [0, 6, 6, 0]);
    g.fill();
    text(r.avg, cols[0], y + 8, 23, c('--text'), 700, 'right');
    text(r.n, cols[1], y + 8, 23, c('--muted'), 400, 'right');
    if (M.hasTime) text(r.time, cols[2], y + 8, 23, c('--muted'), 400, 'right');
  });
  g.fillStyle = c('--muted');
  g.fillRect(bx + (bw * M.avgPct) / 100, top, 1.5, rows.length * rh);
  text(`Dados do Monday, gerado pelo Daily em ${today0().toLocaleDateString('pt-BR')}. A linha marca a média.`, X, Hh - 48, 18, c('--muted'));
  return cv.toDataURL('image/png');
}
async function saveHist() {
  const r = await mon.saveHistory(histImage(), `Histórico ${state.me?.name || ''} ${iso(today0())}`);
  if (r?.ok) toast('Imagem salva');
  else if (!r?.canceled) toast(`Não deu pra salvar: ${r?.error || ''}`, true);
}

function renderUpdated() {
  if (!state.updatedAt) return ($('#updated').textContent = '');
  const min = Math.floor((Date.now() - state.updatedAt) / 60000);
  $('#updated').textContent = min < 1 ? 'Atualizado agora' : `Atualizado há ${min} min`;
}

// barra do dia: o verde (feitas) cresce da esquerda; o resto mostra a cor do status de cada uma.
// Tudo feito = barra toda verde. Dias que já passaram não têm barra.
function bar(list, past = false) {
  if (past) return '<div class="bar off"></div>';
  const pend = list.filter((t) => !t.status.isDone);
  if (!list.length) return '<div class="bar"></div>';
  const done = list.length - pend.length;
  const parts = pend.map((t) => `<i style="flex:1;background:${esc(t.status.color)}"></i>`);
  if (done) parts.unshift(`<i class="ok" style="flex:${done}"></i>`);
  return `<div class="bar${pend.length ? '' : ' all-done'}">${parts.join('')}</div>`;
}

function renderStrip() {
  const all = weekTasks().filter((t) => !state.search || visibleTasksSearchOk(t));
  const s = weekStart(state.weekOffset);
  const tI = iso(today0());
  let html = '';
  const late = state.weekOffset === 0 ? all.filter((t) => isLate(t) && t.date < iso(s)) : [];
  if (late.length) {
    html += `<button class="day late${state.filter === 'late' ? ' sel' : ''}" data-day="late">
      <span class="dow">Atrasadas</span><span class="num">antes desta semana</span>
      <span class="count">${late.length}</span>${bar(late)}</button>`;
  }
  const nod = state.weekOffset === 0 ? all.filter(isNoDate) : [];
  if (nod.length) {
    html += `<button class="day nodate${state.filter === 'nodate' ? ' sel' : ''}" data-day="nodate" title="Tarefas em que você é responsável, mas ninguém pôs prazo">
      <span class="dow">Sem prazo</span><span class="num">peça uma data</span>
      <span class="count">${nod.length}</span>${bar(nod)}</button>`;
  }
  for (let i = 0; i < 7; i++) {
    const d = addDays(s, i);
    const dI = iso(d);
    const list = all.filter((t) => t.date === dI);
    const pend = list.filter((t) => !t.status.isDone).length;
    const done = list.length - pend;
    // passado: quantas você fez · hoje: feitas e as que faltam · futuro: só as que faltam
    // hoje com tudo feito: "6 finalizadas" e embaixo "Todas concluídas!"
    const count =
      dI < tI ? `${done}<small>${done === 1 ? 'feita' : 'feitas'}</small>`
      : dI === tI && !pend && done ? `${done}<small>${done === 1 ? 'finalizada' : 'finalizadas'}</small><em class="all">Todas concluídas!</em>`
      : dI === tI && done ? `${pend}<small>${pend === 1 ? 'falta' : 'faltam'}</small><em>${done} ${done === 1 ? 'feita' : 'feitas'}</em>`
      : `${pend}<small>a fazer</small>`;
    const cls = ['day', dI === tI && 'today', dI < tI && 'past', state.filter === dI && 'sel', !list.length && 'empty'].filter(Boolean).join(' ');
    html += `<button class="${cls}" data-day="${dI}">
      <span class="dow">${DOW[i]}${dI === tI ? ' · hoje' : ''}</span><span class="num">${d.getDate()} ${MES[d.getMonth()]}</span>
      <span class="count">${count}</span>${bar(list, dI < tI)}</button>`;
  }
  const next = all.filter(isNext);
  if (next.length) {
    const a = addDays(s, 7);
    const b = parse(aheadEnd());
    const pend = next.filter((t) => !t.status.isDone).length;
    html += `<button class="day next${state.filter === 'next' ? ' sel' : ''}" data-day="next">
      <span class="dow">Semana que vem</span><span class="num">${DOW[0].toLowerCase()} ${a.getDate()} – ${DOW[dowIdx(b)].toLowerCase()} ${b.getDate()}</span>
      <span class="count">${pend}<small>a fazer</small></span>${bar(next)}</button>`;
  }
  $('#strip').innerHTML = html;
}
function visibleTasksSearchOk(t) {
  const q = state.search.trim().toLowerCase();
  return `${t.name} ${t.parent?.name || ''} ${t.boardName}`.toLowerCase().includes(q);
}

// AD com os hooks: um círculo pro AD todo e uma bolinha por hook (H1, H2, H3)
function hookRowHTML(g, withContext) {
  const tasks = g.tasks;
  const first = tasks[0];
  const pend = tasks.filter((t) => !t.status.isDone);
  const allDone = !pend.length;
  const due = dueInfo({ ...first, date: g.date, status: { isDone: allDone } });
  const n = splitName(g.name);
  const pp = first.parent ? splitParent(first.parent.name) : null;
  const ctx = withContext && pp ? `<span class="ctx">${esc(pp.title)}${pp.sub ? ' · ' + esc(pp.sub) : ''}</span>` : '';
  const starting = pend.filter((t) => isStart(t) && progressOpt(t)).length;
  const tip = allDone ? 'Todos os hooks feitos' : starting ? `Começar os hooks (vão pra ${progressOpt(pend[0]).label})` : 'Concluir os hooks que faltam';
  const same = tasks.every((t) => t.status.label === first.status.label);
  const lead = pend.find((t) => isStart(t)) || pend[0] || first;
  const pill = same ? first.status.label || 'Sem status' : `${tasks.length - pend.length}/${tasks.length} feitos`;
  const chips = g.hooks.map(({ n: hn, t }) => {
    const cls = t.status.isDone ? 'ok' : isDoing(t) ? 'doing' : '';
    return `<button class="hk ${cls}" data-act="hook" data-hid="${esc(t.id)}" title="H${hn}: ${esc(t.status.label || 'Sem status')}">H${hn}</button>`;
  }).join('');
  const sel = pend.length && pend.every((t) => state.sel.has(t.id));
  const nw = newIn(tasks.map((t) => t.id));
  return `<li class="row hooks${allDone ? ' done' : ''}${!allDone && pend.every(isDoing) ? ' doing' : ''}${pend.some(isLate) ? ' is-late' : ''}${sel ? ' sel' : ''}${nw.length ? ' is-new' : ''}" data-id="${esc(g.id)}"${nw.length ? ` data-new="${esc(nw.join(','))}"` : ''}>
    <button class="check" data-act="done" title="${state.selecting ? 'Selecionar' : esc(tip)}">${ICON.check}</button>
    <div class="name" title="${esc(g.name)}">${nw.length ? NEW_TAG : ''}${n.pre ? `<span class="pre">${esc(n.pre)}</span>` : ''}${esc(n.main)}<span class="hks">${chips}</span>${ctx}</div>
    <span class="meta"></span>
    <span class="people">${stackHTML(first.owners, 'Responsável')}${first.reviewers?.length ? `<span class="rev-sep"></span>${stackHTML(first.reviewers, 'Revisor')}` : ''}</span>
    <span class="due ${due.cls}">${esc(due.txt)}</span>
    <button class="pill" data-act="status" style="--c:${esc(lead.status.color)}">${esc(pill)}</button>
    <button class="ext" data-act="open" title="Abrir no Monday">${ICON.ext}</button>
  </li>`;
}

function rowHTML(t, withContext) {
  if (t.hookGroup) return hookRowHTML(t, withContext);
  const due = dueInfo(t);
  const n = splitName(t.name);
  const ctx = withContext && t.parent ? `<span class="ctx">${esc(splitParent(t.parent.name).title)}${splitParent(t.parent.name).sub ? ' · ' + esc(splitParent(t.parent.name).sub) : ''}</span>` : '';
  const tip = t.status.isDone ? 'Feita' : isStart(t) && progressOpt(t) ? `Começar (vai pra ${progressOpt(t).label})` : 'Marcar como feita';
  const nw = newSet.has(String(t.id));
  return `<li class="row${t.status.isDone ? ' done' : ''}${isDoing(t) ? ' doing' : ''}${isLate(t) ? ' is-late' : ''}${state.sel.has(t.id) ? ' sel' : ''}${nw ? ' is-new' : ''}" data-id="${esc(t.id)}"${nw ? ` data-new="${esc(t.id)}"` : ''}>
    <button class="check" data-act="done" title="${state.selecting ? 'Selecionar' : esc(tip)}">${ICON.check}</button>
    <div class="name" title="${esc(t.name)}">${nw ? NEW_TAG : ''}${n.pre ? `<span class="pre">${esc(n.pre)}</span>` : ''}${esc(n.main)}${ctx}</div>
    <span class="meta">${t.seconds ? `<span class="secs" title="Tempo do bloco: ${t.seconds} s">${ICON.clock}${fmtSecs(t.seconds)}</span>` : ''}${
      t.link ? `<button class="mini" data-act="link" title="Abrir o link da tarefa">${ICON.link}</button>` : ''}</span>
    <span class="people">${stackHTML(t.owners, 'Responsável')}${t.reviewers?.length ? `<span class="rev-sep"></span>${stackHTML(t.reviewers, 'Revisor')}` : ''}</span>
    <span class="due ${due.cls}">${esc(due.txt)}</span>
    <button class="pill" data-act="status" style="--c:${esc(t.status.color)}">${esc(t.status.label || 'Sem status')}</button>
    <button class="ext" data-act="open" title="Abrir no Monday">${ICON.ext}</button>
  </li>`;
}

function ring(done, total) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const p = total ? done / total : 0;
  return `<svg class="ring" viewBox="0 0 38 38"><circle class="bg" cx="19" cy="19" r="${r}"/><circle class="fg" cx="19" cy="19" r="${r}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 19 19)"/></svg>`;
}

// botões da demanda: pasta, mockup, a copy (Docs) e a lista de todos os Docs das subtarefas
function linksHTML(g) {
  const t = g.items[0] || {};
  const docs = t.docs || [];
  const extra = docs.filter((d) => d.url !== t.copy).length;
  const btns = [
    t.copy && `<button class="folder-btn" data-act="folder" data-url="${esc(t.copy)}" title="Abrir a copy (Google Docs)">${ICON.doc}Copy</button>`,
    t.folder && `<button class="folder-btn" data-act="folder" data-url="${esc(t.folder)}">${ICON.folder}Pasta da oferta</button>`,
    t.mockup && `<button class="folder-btn" data-act="folder" data-url="${esc(t.mockup)}">${ICON.image}Mockup</button>`,
    extra && `<button class="folder-btn soft" data-act="docs" title="Todos os Docs das subtarefas">${ICON.doc}${t.copy ? 'Outros docs' : 'Docs'} · ${extra}</button>`,
    state.selecting && `<button class="folder-btn soft" data-act="selAll">Selecionar todas</button>`,
  ].filter(Boolean);
  return btns.length ? `<div class="links">${btns.join('')}</div>` : '';
}

function renderByTask(list) {
  const groups = new Map();
  for (const t of list) {
    const key = t.parent ? `p${t.parent.id}` : `b${t.parentBoardId}`;
    if (!groups.has(key)) groups.set(key, { key, parent: t.parent, boardName: t.boardName, items: [] });
    groups.get(key).items.push(t);
  }
  const firstDate = (g) => g.items.filter((t) => !t.status.isDone).map((t) => t.date || '9999').sort()[0] || '9999';
  const sorted = [...groups.values()].sort((a, b) => firstDate(a).localeCompare(firstDate(b)));

  return `<div class="cards">${sorted
    .map((g) => {
      // progresso conta todas as suas subtarefas daquela tarefa, não só as da semana
      const mine = g.parent ? state.tasks.filter((t) => t.parent?.id === g.parent.id) : g.items;
      const done = mine.filter((t) => t.status.isDone).length;
      const p = g.parent ? splitParent(g.parent.name) : { funnel: '', title: 'Tarefas diretas', sub: '', tags: [] };
      const items = [...g.items].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')); // mesma ordem do Monday dentro do dia
      const nw = newIn(mine.map((t) => t.id));
      return `<article class="card${state.closed.has(g.key) ? ' closed' : ''}${nw.length ? ' is-new' : ''}" data-key="${esc(g.key)}"${nw.length ? ` data-new="${esc(nw.join(','))}"` : ''}>
        ${nw.length ? `<span class="new-badge" title="Você foi marcado aqui. Some quando você clicar na demanda.">${ICON.bell}${nw.length === 1 ? 'Novo' : `${nw.length} novas`}</span>` : ''}
        <header data-act="toggle">
          <div class="eyebrow">${p.funnel ? `<span class="funnel">${esc(p.funnel)}</span><span class="sep">·</span>` : ''}<span class="board">${esc(g.boardName)}${g.parent?.group ? ' · ' + esc(g.parent.group) : ''}</span></div>
          <h2>${esc(p.title)}${p.sub ? ` <span class="sub">· ${esc(p.sub)}</span>` : ''}</h2>
          ${p.tags.length ? `<div class="tags">${p.tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
          ${linksHTML(g)}
          <div class="progress">${ring(done, mine.length)}<div class="txt"><b>${done}/${mine.length}</b>feitas</div></div>
        </header>
        <ul class="rows">${withHooks(items).map((t) => rowHTML(t, false)).join('')}</ul>
      </article>`;
    })
    .join('')}</div>`;
}

function renderByDay(list) {
  const s = iso(weekStart(state.weekOffset));
  const sections = [];
  const late = list.filter((t) => t.date && t.date < s);
  if (late.length) sections.push({ title: 'Atrasadas', sub: 'de antes desta semana', items: late, cls: 'late' });
  const nod = list.filter((t) => !t.date);
  if (nod.length) sections.push({ title: 'Sem prazo', sub: 'peça uma data pro gestor', items: nod, cls: 'nodate' });
  const last = state.weekOffset === 0 ? aheadEnd() : weekEnd();
  for (let i = 0; iso(addDays(weekStart(state.weekOffset), i)) <= last; i++) {
    const d = addDays(weekStart(state.weekOffset), i);
    const items = list.filter((t) => t.date === iso(d));
    const sub = iso(d) === iso(today0()) ? 'hoje' : i >= 7 ? 'semana que vem' : '';
    if (items.length) sections.push({ title: `${DOW_LONG[dowIdx(d)]}, ${d.getDate()} ${MES[d.getMonth()]}`, sub, items, cls: i >= 7 ? 'next' : '' });
  }
  return sections
    .map(
      (sec) => `<section class="day-section ${sec.cls}">
        <h3>${esc(sec.title)} <span>${esc(sec.sub)} · ${sec.items.length}</span></h3>
        <article class="card"><ul class="rows">${withHooks([...sec.items].sort((a, b) => natural(a.parent?.name || '', b.parent?.name || ''))).map((t) => rowHTML(t, true)).join('')}</ul></article>
      </section>`
    )
    .join('');
}

function renderList() {
  const el = $('#list');
  if (state.loading && !state.updatedAt) {
    el.innerHTML = '<div class="cards"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
    return;
  }
  state.hookGroups = new Map();
  const list = visibleTasks();
  if (!list.length) {
    const anyWeek = weekTasks().length;
    el.innerHTML = `<div class="empty-state"><h2>${anyWeek ? 'Nada com esse filtro' : 'Semana livre'}</h2><p>${
      anyWeek ? 'Tira o filtro ou mostra as feitas pra ver o resto.' : 'Nenhuma tarefa sua com prazo nesta semana.'
    }</p></div>`;
    return;
  }
  el.innerHTML = state.groupBy === 'dia' ? renderByDay(list) : renderByTask(list);
}

function renderHello() {
  const h = new Date().getHours();
  const first = (state.me?.name || '').split(/\s+/)[0] || '';
  $('#helloSmall').textContent = `${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${first ? ', ' + first : ''}`;
  const tI = iso(today0());
  const tmI = iso(addDays(today0(), 1));
  const pending = (t) => !t.status.isDone;
  const week = weekTasks();
  const today = state.tasks.filter((t) => t.date === tI && pending(t)).length;
  const tomorrow = state.tasks.filter((t) => t.date === tmI && pending(t)).length;
  const late = week.filter(isLate).length;
  const nodate = week.filter(isNoDate).length;
  const done = week.filter((t) => t.status.isDone).length;
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  let title;
  if (state.weekOffset !== 0) title = `Semana com <em>${plural(week.filter(pending).length, 'tarefa', 'tarefas')}</em> pra fazer.`;
  else if (!today && !tomorrow) title = late ? `Nada pra hoje, mas tem <em>${plural(late, 'atrasada', 'atrasadas')}</em>.` : 'Nada pra hoje nem amanhã. <em>Dia livre!</em>';
  else title = `Você tem <em>${plural(today, 'tarefa', 'tarefas')} hoje</em><br>e ${tomorrow} pra amanhã.`;
  $('#helloTitle').innerHTML = title;
  const stat = (icon, n, label, cls, act) =>
    `<button class="stat ${cls}" data-stat="${act}"><span class="si"><svg><use href="#${icon}"/></svg></span><span><b>${n}</b><small>${label}</small></span></button>`;
  const fresh = newSet.size;
  $('#stats').innerHTML =
    (fresh ? stat('i-bell', fresh, fresh === 1 ? 'Nova marcação' : 'Novas marcações', 'new', 'news') : '') +
    (state.weekOffset === 0 ? stat('i-today', today, 'Hoje', '', 'today') : '') +
    (late ? stat('i-alert', late, late === 1 ? 'Atrasada' : 'Atrasadas', 'late', 'late') : '') +
    (nodate ? stat('i-alert', nodate, 'Sem prazo', 'nodate', 'nodate') : '') +
    stat('i-list', week.filter(pending).length, 'Pra fazer', '', 'all') +
    stat('i-done', `${done}/${week.length}`, 'Feitas', '', 'done');
  $('#countInfo').innerHTML = `<b>${visibleTasks().length}</b> tarefas na lista`;
}

function render() {
  calcNew();
  renderHeader();
  renderNewsBtn();
  if (isEsteira()) { renderEsteira(); return; } // modo gestão: a tela é a esteira do time
  renderHello();
  renderStrip();
  renderList();
  if (!$('#remind').hidden) renderRemind();
  updateSel();
  $('#notice').textContent = state.errors.length ? `Alguns quadros não carregaram: ${state.errors.join(' | ')}` : '';
}

// ---------- dados ----------
function apply(data) {
  if (!data) return;
  if (data.loggedIn === false) return showLogin(data.auth ? 'Seu token parou de funcionar. Cole um novo.' : '');
  if (data.error) {
    if (data.auth) return showLogin('Seu token parou de funcionar. Cole um novo.');
    toast(data.error, true);
    return;
  }
  state.me = data.me;
  state.tasks = data.tasks;
  state.options = data.options;
  state.people = data.people || {};
  state.errors = data.errors || [];
  state.news = data.news || [];
  state.done = data.done || {};
  state.updatedAt = data.updatedAt;
  showMain();
  askProfile();
  if (data.needBoards) {
    $('#list').innerHTML = `<div class="empty-state"><h2>Escolha seus quadros</h2><p>Diga em quais quadros do Monday o app deve procurar suas tarefas.</p><button class="btn primary" data-act="boards">Escolher quadros</button></div>`;
    if ($('#drawer').hidden) openDrawer();
    return;
  }
  render();
}

async function load() {
  state.loading = true;
  $('#refresh').classList.add('spin');
  const first = !state.updatedAt;
  if (first) loader.start();
  try {
    apply(await mon.getTasks());
  } finally {
    state.loading = false;
    $('#refresh').classList.remove('spin');
    if (first) loader.end();
  }
}

function showLogin(msg = '') {
  $('#main').hidden = true;
  $('#login').hidden = false;
  $('#loginError').textContent = msg;
  $('#token').focus();
  tutorial.start();
}
function showMain() {
  $('#login').hidden = true;
  $('#main').hidden = false;
  tutorial.stop();
}

// ---------- mudar status ----------
const findTask = (id) => state.tasks.find((t) => t.id === id);

async function changeStatus(t, opt) {
  if (!t.statusCol) return toast('Esse quadro não tem coluna de status', true);
  if (opt.isDone && !t.status.isDone && (askTime(t) || t.linkCol)) return openFinish(t, opt);
  const before = { ...t.status };
  t.status = { label: opt.label, index: opt.index, color: opt.color, isDone: opt.isDone };
  render();
  const res = await mon.setStatus({ boardId: t.boardId, itemId: t.id, columnId: t.statusCol, index: opt.index });
  if (!res.ok) {
    t.status = before;
    render();
    return toast(`Não deu pra mudar: ${res.error}`, true);
  }
  toast(opt.isDone ? 'Feita!' : `Status: ${opt.label}`);
}

// ---------- concluir: pede tempo do bloco e link ----------
const fmtSecs = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(Math.round(n % 60)).padStart(2, '0')}`;

// "2:50" ou "2m50" = min:seg · "3" ou "2,5" = minutos · "170s" = segundos
function parseTime(txt) {
  const v = String(txt || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!v) return null;
  let m;
  if ((m = v.match(/^(\d+)[:m](\d{1,2})s?$/))) return Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  if ((m = v.match(/^(\d+)(s|seg|segundos?)$/))) return Number(m[1]);
  if ((m = v.match(/^(\d+(?:[.,]\d+)?)(m|min|minutos?)?$/))) return Math.round(Number(m[1].replace(',', '.')) * 60);
  return NaN;
}
const okUrl = (u) => /^https?:\/\/\S+\.\S+/i.test(String(u || '').trim());

let finishing = null;
// list: uma tarefa ou os hooks de um AD (o mesmo link vai pra todos)
function openFinish(t, opt, list = [t]) {
  const time = list.length === 1 && askTime(t);
  finishing = { t, opt, list, time, link: list.some((x) => x.linkCol) };
  const p = t.parent ? splitParent(t.parent.name) : null;
  const g = list.length > 1 && state.hookGroups.get(hookOf(t)?.key);
  $('#finishTask').textContent = g ? `${g.name} · ${list.map((x) => 'H' + hookOf(x).n).join(', ')}` : t.name;
  $('#finishCtx').textContent = p ? `${p.title}${p.sub ? ' · ' + p.sub : ''}` : t.boardName;
  $('#fTimeWrap').hidden = !time;
  $('#fLinkWrap').hidden = !finishing.link;
  $('#fTime').value = t.seconds ? fmtSecs(t.seconds) : '';
  $('#fLink').value = list.length === 1 ? t.link || '' : '';
  $('#fFolder').hidden = !t.folder;
  $('#fFolder').dataset.url = t.folder || '';
  $('#fMockup').hidden = !t.mockup;
  $('#fMockup').dataset.url = t.mockup || '';
  $('#finishStatus').textContent = opt.label;
  $('#finishStatus').style.setProperty('--c', opt.color);
  updateFinish();
  $('#finishShade').hidden = false;
  $('#finish').hidden = false;
  (time ? $('#fTime') : $('#fLink')).focus();
}
function closeFinish() {
  finishing = null;
  $('#finishShade').hidden = true;
  $('#finish').hidden = true;
}
function updateFinish() {
  if (!finishing) return;
  const secs = parseTime($('#fTime').value);
  const hint = $('#fTimeHint');
  if (secs === null) { hint.textContent = 'Ex.: 2:50 (min:seg), 3 (minutos) ou 170s'; hint.className = 'hint'; }
  else if (Number.isNaN(secs) || secs <= 0) { hint.textContent = 'Não entendi. Use 2:50, 3 ou 170s'; hint.className = 'hint bad'; }
  else { hint.textContent = `= ${secs} segundos`; hint.className = 'hint good'; }
  const url = $('#fLink').value.trim();
  $('#fLinkHint').textContent = url && !okUrl(url) ? 'Cole o link inteiro (começando com https://)'
    : finishing.list.length > 1 ? `O mesmo link vai pros ${finishing.list.length} hooks` : '';
  const timeOk = !finishing.time || (secs > 0 && !Number.isNaN(secs));
  const linkOk = !finishing.link || okUrl(url);
  $('#finishGo').disabled = !(timeOk && linkOk);
}
async function submitFinish(skip) {
  if (!finishing) return;
  const { opt, list, time } = finishing;
  const secs = skip || !time ? null : parseTime($('#fTime').value);
  const url = skip ? '' : $('#fLink').value.trim();
  closeFinish();
  const jobs = list.map((t) => ({ t, before: { status: { ...t.status }, seconds: t.seconds, link: t.link } }));
  for (const { t } of jobs) {
    t.status = { label: opt.label, index: opt.index, color: opt.color, isDone: opt.isDone };
    if (secs > 0) t.seconds = secs;
    if (okUrl(url) && t.linkCol) t.link = url;
  }
  render();
  let fail = 0;
  for (const { t, before } of jobs) {
    const res = await mon.finish({
      boardId: t.boardId, itemId: t.id, statusCol: t.statusCol, index: opt.index,
      timeCol: time ? t.timeCol : null, seconds: secs, linkCol: t.linkCol, url: okUrl(url) ? url : '', linkText: t.name,
    });
    if (!res.ok) { fail++; Object.assign(t, before); if (list.length === 1) { render(); return toast(`Não deu pra concluir: ${res.error}`, true); } }
  }
  if (fail) { render(); return toast(`${fail} não concluíram. Tenta de novo.`, true); }
  toast(list.length > 1 ? `${list.length} hooks feitos!` : secs > 0 ? `Feita! Tempo: ${secs}s` : 'Feita!');
}

function placePop(pop, anchor, cls = '') {
  pop.className = `pop ${cls}`;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const h = pop.offsetHeight;
  const w = pop.offsetWidth;
  pop.style.left = `${Math.max(10, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 10))}px`;
  pop.style.top = `${r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6}px`;
}

function openDocsPop(docs, anchor) {
  const pop = $('#pop');
  pop.innerHTML = docs.map((d, i) => `<button data-i="${i}">${ICON.doc}<span>${esc(d.name)}</span></button>`).join('');
  placePop(pop, anchor, 'list');
  pop.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pop.hidden = true;
    mon.openUrl(docs[Number(b.dataset.i)].url);
  };
}

function openStatusPop(t, anchor) {
  const opts = state.options[t.boardId] || [];
  if (!opts.length) return toast('Não achei as opções de status desse quadro', true);
  const pop = $('#pop');
  pop.innerHTML = opts
    .map((o) => `<button data-index="${o.index}" class="${o.index === Number(t.status.index) ? 'cur' : ''}" style="--c:${esc(o.color)}">${esc(o.label)}</button>`)
    .join('');
  placePop(pop, anchor);
  pop.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pop.hidden = true;
    const opt = opts.find((o) => o.index === Number(b.dataset.index));
    if (opt && opt.index !== Number(t.status.index)) changeStatus(t, opt);
  };
}

// círculo: "A iniciar" vai pra "Em andamento"; daí em diante conclui
function stepTask(t, btn, e) {
  if (t.status.isDone) { e.stopPropagation(); return openStatusPop(t, btn); }
  const prog = progressOpt(t);
  if (isStart(t) && prog) return changeStatus(t, prog);
  const opt = (state.options[t.boardId] || []).find((o) => o.isDone);
  if (!opt) { e.stopPropagation(); return openStatusPop(t, btn); }
  changeStatus(t, opt);
}

// AD com hooks: bolinha H1/H2/H3 anda um hook; o círculo anda o AD todo
function hookGroupAct(g, act, btn, e) {
  const pend = g.tasks.filter((t) => !t.status.isDone);
  if (act === 'hook') { const t = findTask(btn.dataset.hid); return t && stepTask(t, btn, e); }
  if (act === 'open') { const t = g.tasks.find((x) => x.url); return t && mon.openUrl(t.url); }
  if (act === 'status') { e.stopPropagation(); return openGroupStatusPop(g, btn); }
  if (act !== 'done') return;
  if (!pend.length) { e.stopPropagation(); return openGroupStatusPop(g, btn); }
  const starting = pend.filter((t) => isStart(t) && progressOpt(t));
  if (starting.length) return bulkStatus((t) => progressOpt(t), starting);
  finishHooks(pend, btn, e);
}
function finishHooks(list, btn, e) {
  const opt = (state.options[list[0].boardId] || []).find((o) => o.isDone);
  if (!opt) { e?.stopPropagation(); return openGroupStatusPop({ tasks: list }, btn); }
  if (list.some((t) => t.linkCol)) return openFinish(list[0], opt, list);
  bulkStatus(() => opt, list);
}
function openGroupStatusPop(g, anchor) {
  const t = g.tasks[0];
  const opts = state.options[t.boardId] || [];
  if (!opts.length) return toast('Não achei as opções de status desse quadro', true);
  const pop = $('#pop');
  pop.innerHTML = opts
    .map((o) => `<button data-index="${o.index}" class="${g.tasks.every((x) => Number(x.status.index) === o.index) ? 'cur' : ''}" style="--c:${esc(o.color)}">${esc(o.label)}</button>`)
    .join('') + `<small class="pop-note">Muda os ${g.tasks.length} hooks juntos.</small>`;
  placePop(pop, anchor);
  pop.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    pop.hidden = true;
    const opt = opts.find((o) => o.index === Number(b.dataset.index));
    if (!opt) return;
    const todo = g.tasks.filter((x) => Number(x.status.index) !== opt.index);
    if (opt.isDone) return finishHooks(todo.filter((x) => !x.status.isDone), anchor);
    bulkStatus(() => opt, todo);
  };
}

// ---------- selecionar várias e mudar o status de todas ----------
function setSelecting(on) {
  state.selecting = on;
  if (!on) state.sel.clear();
  state.lastSel = null;
  render();
}
function toggleSel(id, range) {
  if (!state.selecting) { state.selecting = true; render(); }
  const ids = [...document.querySelectorAll('#list .row')].map((r) => r.dataset.id);
  if (range && state.lastSel && ids.includes(state.lastSel)) {
    const [a, b] = [ids.indexOf(state.lastSel), ids.indexOf(id)].sort((x, y) => x - y);
    ids.slice(a, b + 1).flatMap(rowTaskIds).forEach((x) => state.sel.add(x));
  } else {
    const tids = rowTaskIds(id);
    const all = tids.every((x) => state.sel.has(x));
    tids.forEach((x) => (all ? state.sel.delete(x) : state.sel.add(x)));
  }
  state.lastSel = id;
  updateSel();
}
// atualiza só as marcas e a barra, sem redesenhar a lista
function updateSel() {
  for (const id of [...state.sel]) if (!findTask(id)) state.sel.delete(id);
  document.querySelectorAll('#list .row').forEach((r) => r.classList.toggle('sel', rowTaskIds(r.dataset.id).every((x) => state.sel.has(x))));
  document.body.classList.toggle('selecting', state.selecting);
  $('#selMode').classList.toggle('on', state.selecting);
  const n = state.sel.size;
  $('#selBar').hidden = !state.selecting;
  $('#selCount').textContent = n ? `${n} ${n === 1 ? 'selecionada' : 'selecionadas'}` : 'Clique nas tarefas pra selecionar';
  $('#selDoing').disabled = $('#selStatus').disabled = !n;
}
// status em comum entre os quadros das selecionadas (concluir fica de fora: ele pede tempo e link de cada uma)
function openBulkPop(anchor) {
  const tasks = [...state.sel].map(findTask).filter(Boolean);
  const seen = new Map();
  for (const t of tasks) for (const o of state.options[t.boardId] || []) if (!o.isDone && !seen.has(o.label.toLowerCase())) seen.set(o.label.toLowerCase(), o);
  const pop = $('#pop');
  pop.innerHTML = [...seen.values()].map((o) => `<button data-label="${esc(o.label)}" style="--c:${esc(o.color)}">${esc(o.label)}</button>`).join('') +
    '<small class="pop-note">Pra concluir, use o círculo de cada uma: ele pede o tempo e o link.</small>';
  placePop(pop, anchor);
  pop.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pop.hidden = true;
    const label = b.dataset.label.toLowerCase();
    bulkStatus((t) => (state.options[t.boardId] || []).find((o) => o.label.toLowerCase() === label));
  };
}
async function bulkStatus(pick, only = null) {
  const list = only || [...state.sel].map(findTask).filter(Boolean);
  const jobs = list.map((t) => ({ t, opt: pick(t), before: { ...t.status } })).filter((j) => j.opt && j.opt.index !== Number(j.t.status.index));
  if (!jobs.length) return toast('Nada pra mudar nessas');
  for (const j of jobs) j.t.status = { label: j.opt.label, index: j.opt.index, color: j.opt.color, isDone: j.opt.isDone };
  if (!only) state.sel.clear();
  render();
  let fail = 0;
  const queue = [...jobs];
  const worker = async () => {
    while (queue.length) {
      const j = queue.shift();
      const res = await mon.setStatus({ boardId: j.t.boardId, itemId: j.t.id, columnId: j.t.statusCol, index: j.opt.index });
      if (!res.ok) { fail++; j.t.status = j.before; }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  if (fail) { render(); return toast(`${fail} não mudaram. Tenta de novo.`, true); }
  toast(jobs.length === 1 ? `Status: ${jobs[0].opt.label}` : `${jobs.length} tarefas: ${jobs[0].opt.label}`);
}

// ---------- quadros ----------
let boardsCache = [];
let boardSel = new Set();
let boardAll = false;
const inactive = (b) => /inativ/i.test(b.name);
async function openDrawer() {
  $('#shade').hidden = false;
  $('#drawer').hidden = false;
  loadAppPrefs();
  drawGestaoSettings();
  $('#boardList').innerHTML = '<p class="muted" style="padding:10px">Carregando quadros…</p>';
  try {
    const { boards, selected, all } = await mon.listBoards();
    boardsCache = boards;
    boardSel = new Set(selected);
    boardAll = Boolean(all);
    $('#allBoards').checked = boardAll;
    drawBoards();
  } catch (e) {
    $('#boardList').innerHTML = `<p class="error" style="padding:10px">${esc(e.message)}</p>`;
  }
}
function drawBoards() {
  const sel = boardSel;
  const all = boardAll;
  $('#boardList').classList.toggle('all', all);
  $('#boardsHelp').textContent = all
    ? 'O app olha todos os quadros, até os que você não costuma abrir. Fica um pouco mais lento pra carregar. Quadro com "inativo" no nome fica de fora daqui, mas conta no histórico.'
    : 'Marque onde você costuma ter tarefas. O app busca as suas (e as subtarefas) só nesses.';
  const q = $('#boardSearch').value.trim().toLowerCase();
  const byWs = new Map();
  for (const b of boardsCache) {
    if (q && !b.name.toLowerCase().includes(q)) continue;
    if (!byWs.has(b.workspace)) byWs.set(b.workspace, []);
    byWs.get(b.workspace).push(b);
  }
  $('#boardList').innerHTML =
    [...byWs]
      .map(
        ([ws, list]) =>
          `<h4>${esc(ws || 'Principal')}</h4>` +
          list.map((b) => `<label class="board-item"><input type="checkbox" value="${esc(b.id)}" ${(all ? !inactive(b) : sel.has(b.id)) ? 'checked' : ''}${all ? ' disabled' : ''}>${esc(b.name)}</label>`).join('')
      )
      .join('') || '<p class="muted" style="padding:10px">Nenhum quadro encontrado.</p>';
}
function closeDrawer() {
  $('#shade').hidden = true;
  $('#drawer').hidden = true;
}

// ---------- eventos ----------
function wire() {
  $('#prev').innerHTML = ICON.left;
  $('#next').innerHTML = ICON.right;
  $('#refresh').innerHTML = ICON.refresh;
  $('#settings').innerHTML = ICON.gear;

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = $('#token').value.trim();
    if (!token) return;
    $('#loginError').textContent = 'Conferindo…';
    const res = await mon.login(token);
    if (!res.ok) return ($('#loginError').textContent = res.error);
    $('#token').value = '';
    load();
  });

  $('#prev').onclick = () => { state.weekOffset--; state.filter = null; render(); };
  $('#next').onclick = () => { state.weekOffset++; state.filter = null; render(); };
  $('#thisWeek').onclick = () => { state.weekOffset = 0; state.filter = null; render(); };
  $('#refresh').onclick = () => (isEsteira() ? loadEsteira() : load());
  $('#settings').onclick = openDrawer;
  $('#monthStat').onclick = openHist;
  $('#histShade').onclick = closeHist;
  $('#hist').onclick = (e) => {
    const a = e.target.closest('[data-hist]')?.dataset.hist;
    if (a === 'close') closeHist();
    if (a === 'save') saveHist();
    if (a === 't' || a === 'n') { localStorage.setItem('histBy', a); renderHist(); }
  };
  mon.onHistory((done) => { state.done = done; renderMonth(); });
  $('#newsBtn').onclick = (e) => ($('#pop').hidden || !$('#pop').classList.contains('news') ? openNewsPop(e.currentTarget) : ($('#pop').hidden = true));
  $('#styleSeg').onclick = (e) => { const v = e.target.closest('button')?.dataset.style; if (v) setPref('style', v); };
  $('#themeSeg').onclick = (e) => { const v = e.target.closest('button')?.dataset.theme; if (v) setPref('theme', v); };
  $('#colorSwatches').onclick = (e) => { const v = e.target.closest('button')?.dataset.color; if (v) setPref('color', v); };
  $('#stats').onclick = (e) => {
    const a = e.target.closest('[data-stat]')?.dataset.stat;
    if (!a) return;
    if (a === 'today') state.filter = state.filter === iso(today0()) ? null : iso(today0());
    if (a === 'late') state.filter = state.filter === 'late' ? null : 'late';
    if (a === 'nodate') state.filter = state.filter === 'nodate' ? null : 'nodate';
    if (a === 'news') return openNewsPop($('#newsBtn'));
    if (a === 'all') state.filter = null;
    if (a === 'done') { state.hideDone = !state.hideDone; localStorage.setItem('hideDone', state.hideDone ? '1' : '0'); }
    render();
  };

  $('#groupSeg').onclick = (e) => {
    const g = e.target.closest('button')?.dataset.g;
    if (!g) return;
    state.groupBy = g;
    localStorage.setItem('groupBy', g);
    render();
  };
  $('#hideDone').onchange = (e) => {
    state.hideDone = e.target.checked;
    localStorage.setItem('hideDone', state.hideDone ? '1' : '0');
    render();
  };
  $('#selMode').onclick = () => setSelecting(!state.selecting);
  $('#selExit').onclick = () => setSelecting(false);
  $('#selClear').onclick = () => { state.sel.clear(); updateSel(); };
  $('#selAllVis').onclick = () => { visibleTasks().filter((t) => !t.status.isDone).forEach((t) => state.sel.add(t.id)); updateSel(); };
  $('#selDoing').onclick = () => bulkStatus((t) => progressOpt(t));
  $('#selStatus').onclick = (e) => openBulkPop(e.currentTarget);
  $('#search').oninput = (e) => { state.search = e.target.value; render(); };

  $('#strip').onclick = (e) => {
    const d = e.target.closest('[data-day]')?.dataset.day;
    if (!d) return;
    state.filter = state.filter === d ? null : d;
    render();
  };
  $('#filterChip').onclick = (e) => {
    if (e.target.closest('[data-act="clear"]')) { state.filter = null; render(); }
  };

  $('#list').onclick = (e) => {
    // clicou numa demanda nova (no card todo, ou na linha na visão por dia): o selo "Novo" some
    const nwEl = e.target.closest('.card[data-new]') || e.target.closest('.row[data-new]');
    if (nwEl) markSeen(nwEl.dataset.new.split(','));
    // seleção: no modo "Selecionar várias", ou com Ctrl/Shift + clique em qualquer tarefa
    const row = e.target.closest('.row');
    if (row && (state.selecting || e.ctrlKey || e.metaKey || e.shiftKey) && !e.target.closest('[data-act="status"],[data-act="open"],[data-act="link"],[data-act="hook"]')) {
      e.preventDefault();
      return toggleSel(row.dataset.id, e.shiftKey);
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'selAll') {
      e.stopPropagation();
      const ids = [...btn.closest('.card').querySelectorAll('.row:not(.done)')].flatMap((r) => rowTaskIds(r.dataset.id));
      const all = ids.every((id) => state.sel.has(id));
      ids.forEach((id) => (all ? state.sel.delete(id) : state.sel.add(id)));
      return updateSel();
    }
    if (act === 'docs') {
      e.stopPropagation();
      const g = btn.closest('.card');
      const t = findTask(rowTaskIds(g.querySelector('.row')?.dataset.id)[0]);
      return openDocsPop((t?.docs || []).filter((d) => d.url !== t.copy), btn);
    }
    if (act === 'boards') return openDrawer();
    if (act === 'folder') { e.stopPropagation(); return mon.openUrl(btn.dataset.url); }
    if (act === 'toggle') {
      const key = btn.closest('.card').dataset.key;
      state.closed.has(key) ? state.closed.delete(key) : state.closed.add(key);
      localStorage.setItem('closed', JSON.stringify([...state.closed]));
      btn.closest('.card').classList.toggle('closed');
      return;
    }
    const g = state.hookGroups.get(btn.closest('.row')?.dataset.id);
    if (g) return hookGroupAct(g, act, btn, e);
    const t = findTask(btn.closest('.row')?.dataset.id);
    if (!t) return;
    if (act === 'open' && t.url) mon.openUrl(t.url);
    if (act === 'link' && t.link) mon.openUrl(t.link);
    if (act === 'status') { e.stopPropagation(); openStatusPop(t, btn); }
    if (act === 'done') stepTask(t, btn, e);
  };

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#pop, [data-act="status"], [data-act="done"], [data-act="hook"], [data-act="docs"], #selStatus, [data-est="person"], [data-est="boards"], #newsBtn, [data-stat="news"]')) $('#pop').hidden = true;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#pop').hidden) return ($('#pop').hidden = true);
      if (!$('#profileAsk').hidden) return closeProfileAsk();
      if (!$('#suggest').hidden) return closeSuggest();
      if (!$('#hist').hidden) return closeHist();
      if (est.panel) return closePanel();
      closeDrawer();
      if (finishing) closeFinish();
      else if (!$('#remind').hidden) closeRemind();
      else if (state.selecting) setSelecting(false);
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'r') { e.preventDefault(); isEsteira() ? loadEsteira() : load(); }
  });
  $('#list').addEventListener('scroll', () => ($('#pop').hidden = true));

  $('#boardSearch').oninput = () => drawBoards();
  $('#allBoards').onchange = (e) => { boardAll = e.target.checked; drawBoards(); };
  $('#boardList').onchange = (e) => {
    if (e.target.type !== 'checkbox') return;
    e.target.checked ? boardSel.add(e.target.value) : boardSel.delete(e.target.value);
  };
  $('#shade').onclick = closeDrawer;
  $('#cancelBoards').onclick = closeDrawer;
  $('#saveBoards').onclick = async () => {
    const ids = [...boardSel];
    if (!ids.length && !boardAll) return toast('Marque pelo menos um quadro', true);
    await mon.saveBoards(ids, boardAll);
    closeDrawer();
    state.updatedAt = null;
    load();
  };
  $('#logout').onclick = async () => {
    await mon.logout();
    closeDrawer();
    state.tasks = [];
    state.updatedAt = null;
    showLogin();
  };

  $('#fTime').oninput = updateFinish;
  $('#fLink').oninput = updateFinish;
  $('#fFolder').onclick = () => mon.openUrl($('#fFolder').dataset.url);
  $('#fMockup').onclick = () => mon.openUrl($('#fMockup').dataset.url);
  $('#finishShade').onclick = closeFinish;
  $('#finishCancel').onclick = closeFinish;
  $('#finishSkip').onclick = () => submitFinish(true);
  $('#finishForm').onsubmit = (e) => { e.preventDefault(); if (!$('#finishGo').disabled) submitFinish(false); };

  // foto que não carregou vira bolinha com as iniciais
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains('av')) return;
    const name = img.dataset.name || '?';
    const span = document.createElement('span');
    span.className = 'av ini';
    span.style.setProperty('--h', hue(name));
    span.title = img.title;
    span.textContent = initials(name);
    img.replaceWith(span);
  }, true);

  mon.onUpdate(apply);
  setInterval(renderUpdated, 30000);
  wireApp();
  wireGestao();
}

// abertura: o D aparece, a bolinha pisca 2 vezes e a tela entra
// (só começa quando a janela já está na tela, senão a animação roda escondida)
function playSplash() {
  const el = $('#splash');
  if (!el) return;
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    el.classList.add('play');
    setTimeout(() => { splash.animDone = true; closeSplash(); }, 2200);
    setTimeout(() => { splash.waitMax = true; closeSplash(); }, 6000); // nunca segura mais que isso só procurando
  }));
  if (document.visibilityState === 'visible') go();
  else document.addEventListener('visibilitychange', function once() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', once);
    go();
  });
}

// ---------- janela, avisos, preferências e atualização ----------
const splash = { animDone: false, waitMax: false, gone: false, busy: false };
const LOAD_MSGS = ['Buscando suas tarefas…', 'Juntando as subtarefas…', 'Pegando as fotos do time…', 'Quase lá…'];
let loadMsgTimer = null;
let upd = { state: 'dev' };

function closeSplash() {
  const el = $('#splash');
  if (!el || splash.gone || !splash.animDone) return;
  const busy = upd.atStart && ['downloading', 'installing'].includes(upd.state);
  if (busy || (upd.state === 'checking' && !splash.waitMax)) return;
  if (splash.busy) return loader.waiting();
  splash.gone = true;
  clearInterval(loadMsgTimer);
  loadMsgTimer = null;
  el.classList.add('out');
  setTimeout(() => { if (splash.gone) { el.hidden = true; el.classList.remove('wait'); } }, 500);
}

// tela de carregando (a mesma da abertura): na primeira busca e logo depois do login
const loader = {
  start() {
    splash.busy = true;
    const el = $('#splash');
    if (!splash.gone) return;
    splash.gone = false;
    splash.animDone = true;
    el.hidden = false;
    el.classList.add('play', 'wait');
    requestAnimationFrame(() => el.classList.remove('out'));
    loader.waiting();
  },
  waiting() {
    const el = $('#splash');
    if (el.classList.contains('wait') && loadMsgTimer) return;
    el.classList.add('wait');
    let i = 0;
    const msg = $('#splashMsg');
    const tick = () => {
      if (['downloading', 'installing', 'checking'].includes(upd.state) && upd.atStart) return;
      msg.textContent = LOAD_MSGS[Math.min(i++, LOAD_MSGS.length - 1)];
      msg.classList.add('on');
    };
    tick();
    clearInterval(loadMsgTimer);
    loadMsgTimer = setInterval(tick, 1700);
  },
  end() {
    splash.busy = false;
    closeSplash();
  },
};

function showUpdate(u) {
  upd = u || upd;
  const msg = $('#splashMsg');
  if (msg) {
    const txt = upd.state === 'downloading' ? `Baixando a versão ${upd.version}… ${upd.percent || 0}%`
      : upd.state === 'installing' ? 'Instalando a versão nova…'
      : upd.state === 'checking' && splash.animDone ? 'Procurando atualização…' : '';
    if (txt || !splash.busy) {
      msg.textContent = txt;
      msg.classList.toggle('on', Boolean(txt));
    }
  }
  // atualização que chegou com o app já aberto
  const bar = $('#updBar');
  if (upd.state === 'ready') { $('#updText').textContent = `Versão ${upd.version} pronta`; bar.hidden = false; }
  else if (upd.state === 'installing' && splash.gone) { $('#updText').textContent = 'Instalando… o Daily já volta'; $('#updGo').hidden = true; bar.hidden = false; }
  else if (!(upd.state === 'downloading' && !upd.atStart)) bar.hidden = true;
  if (upd.state === 'downloading' && !upd.atStart) { $('#updText').textContent = `Baixando versão ${upd.version}… ${upd.percent || 0}%`; $('#updGo').hidden = true; bar.hidden = false; }
  if (upd.state === 'ready') $('#updGo').hidden = false;
  const info = { dev: 'Rodando pelo código (sem atualização automática)', checking: 'Procurando…', none: 'Você está na última versão',
    error: 'Não deu pra conferir agora', downloading: `Baixando ${upd.version}…`, ready: `Versão ${upd.version} pronta`, installing: 'Instalando…', idle: '' }[upd.state] || '';
  $('#updInfo').textContent = info;
  closeSplash();
}

// som suave: duas notas curtas, baixinho
let actx;
function chime() {
  try {
    actx = actx || new AudioContext();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + 0.03;
    const out = actx.createGain();
    out.gain.value = 0.16;
    out.connect(actx.destination);
    [[659.25, 0], [987.77, 0.14]].forEach(([f, d]) => {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(0.6, t + d + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.1);
      o.connect(g).connect(out);
      o.start(t + d);
      o.stop(t + d + 1.2);
    });
  } catch {}
}

async function loadAppPrefs() {
  const p = await mon.getPrefs();
  $('#prefSound').checked = p.sound;
  $('#prefAuto').checked = p.autostart;
  $('#prefRemind').checked = p.remind !== false;
  $('#prefAuto').disabled = !p.packaged;
  $('#appVersion').textContent = 'v' + p.version;
  showUpdate(await mon.getUpdate());
}

const MAX_ICON = '<svg viewBox="0 0 12 12"><rect x="2.5" y="2.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
const RESTORE_ICON = '<svg viewBox="0 0 12 12"><rect x="2" y="4" width="6" height="6" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4.5 2.5h4a1.5 1.5 0 0 1 1.5 1.5v4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
const setMaxIcon = (max) => { $('#wMax').innerHTML = max ? RESTORE_ICON : MAX_ICON; $('#wMax').title = max ? 'Restaurar' : 'Maximizar'; };

// ícone do perfil: a função (IA = brilho, Editor = tesoura) com um selo da área (VSL = vídeo, ADS = megafone)
const PROFILE_ICON = {
  ia: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  ed: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/>',
  vsl: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
  ads: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
};
const svgI = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function profileIcons() {
  document.querySelectorAll('[data-profile]').forEach((b) => {
    if (b.querySelector('.pi')) return;
    const [role, area] = b.dataset.profile.split('-');
    b.insertAdjacentHTML('afterbegin', `<span class="pi ${area}">${svgI(PROFILE_ICON[role])}<i>${svgI(PROFILE_ICON[area])}</i></span>`);
  });
}
function drawProfile() {
  profileIcons();
  const p = profile();
  document.querySelectorAll('[data-profile]').forEach((b) => b.classList.toggle('on', b.dataset.profile === p));
  $('#profileNote').textContent = !p ? 'Escolha a sua área pra o Daily se ajustar.'
    : isAds() ? 'ADS: os hooks do mesmo AD viram uma tarefa só (marque H1, H2, H3) e concluir pede só o link.'
    : 'VSL: cada tarefa aparece sozinha e concluir pede o tempo editado e o link.';
}
function setProfile(p) {
  localStorage.setItem('profile', p);
  localStorage.setItem('profileAsked', '1');
  drawProfile();
  render();
}
// primeira vez: pergunta o perfil (dá pra trocar nas configurações)
function askProfile() {
  if (profile() || localStorage.getItem('profileAsked')) return;
  $('#profileShade').hidden = false;
  $('#profileAsk').hidden = false;
}
function closeProfileAsk() {
  localStorage.setItem('profileAsked', '1');
  $('#profileShade').hidden = true;
  $('#profileAsk').hidden = true;
}

// ---------- últimas marcações ----------
function renderNewsBtn() {
  const b = $('#newsBtn');
  const n = newSet.size;
  b.innerHTML = `${ICON.bell}${n ? `<span class="news-dot">${n > 9 ? '9+' : n}</span>` : ''}`;
  b.classList.toggle('has-new', n > 0);
  b.title = n ? `Últimas marcações · ${n} ${n === 1 ? 'nova' : 'novas'}` : 'Últimas marcações';
}
// tira o selo das tarefas (no app e no arquivo), sem redesenhar a lista toda
function markSeen(ids) {
  ids = ids.map(String).filter((id) => newSet.has(id));
  if (!ids.length) return;
  state.news = state.news.map((x) => (ids.includes(String(x.id)) ? { ...x, seen: true } : x));
  mon.newsSeen?.(ids);
  calcNew();
  for (const el of document.querySelectorAll('#list [data-new]')) {
    const left = newIn(el.dataset.new.split(','));
    if (left.length) { el.dataset.new = left.join(','); continue; }
    el.removeAttribute('data-new');
    el.classList.remove('is-new');
    const tag = el.matches('.card') ? el.querySelector(':scope > .new-badge') : el.querySelector('.new-tag');
    if (tag) { tag.classList.add('out'); setTimeout(() => tag.remove(), 260); }
  }
  for (const el of document.querySelectorAll('#list .card[data-new] > .new-badge')) {
    const n = el.parentElement.dataset.new.split(',').length;
    el.lastChild.textContent = n === 1 ? 'Novo' : `${n} novas`;
  }
  renderNewsBtn();
  if (!$('#hello').hidden) renderHello();
}
const ago = (ms) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
};
function openNewsPop(anchor) {
  const pop = $('#pop');
  const list = [...state.news].sort((a, b) => b.at - a.at).slice(0, 25);
  const n = newSet.size;
  pop.innerHTML = `<div class="news-head"><b>Últimas marcações</b>${n ? `<button class="news-all" data-all>Marcar todas como vistas</button>` : ''}</div>${
    list.length
      ? list.map((x) => {
          const t = findTask(x.id);
          const p = x.parent ? splitParent(x.parent) : null;
          const nw = newSet.has(String(x.id));
          const due = t ? dueInfo(t) : null;
          const sub = [p ? p.title + (p.sub ? ' · ' + p.sub : '') : x.board, !t && 'não está mais com você'].filter(Boolean).join(' · ');
          return `<button class="news-item${nw ? ' on' : ''}${t ? '' : ' gone'}" data-id="${esc(x.id)}">
            <i class="nd"></i>
            <span class="nt"><b>${esc(x.name)}</b><small>${esc(sub)}</small></span>
            <span class="nr"><small>${esc(ago(x.at))}</small>${due ? `<em class="${due.cls}">${esc(due.txt)}</em>` : ''}</span>
          </button>`;
        }).join('')
      : '<div class="news-empty">Nada por aqui ainda.<br>Quando alguém te marcar numa tarefa nova, ela aparece aqui.</div>'
  }`;
  placePop(pop, anchor, 'news');
  pop.onclick = (e) => {
    if (e.target.closest('[data-all]')) { markSeen([...newSet]); return openNewsPop(anchor); }
    const b = e.target.closest('.news-item');
    if (!b) return;
    pop.hidden = true;
    goToTask(b.dataset.id);
  };
}
// leva até a tarefa: troca de semana se precisar, abre o card e dá um brilho na linha
function goToTask(id) {
  const t = findTask(id);
  markSeen([id]);
  if (!t) {
    const x = state.news.find((n) => String(n.id) === String(id));
    return x?.url ? mon.openUrl(x.url) : toast('Essa tarefa não está mais na sua lista');
  }
  if (typeof isEsteira === 'function' && isEsteira()) setView('mine');
  state.filter = null;
  state.search = '';
  $('#search').value = '';
  if (t.status.isDone && state.hideDone) { state.hideDone = false; localStorage.setItem('hideDone', '0'); }
  state.weekOffset = 0;
  if (!weekTasks().includes(t) && t.date) state.weekOffset = Math.floor(daysBetween(weekStart(0), parse(t.date)) / 7);
  const key = t.parent ? `p${t.parent.id}` : `b${t.parentBoardId}`;
  if (state.closed.delete(key)) localStorage.setItem('closed', JSON.stringify([...state.closed]));
  render();
  const hg = [...state.hookGroups.values()].find((g) => g.tasks.some((x) => x.id === t.id));
  const row = $(`#list .row[data-id="${CSS.escape(hg ? hg.id : t.id)}"]`);
  if (!row) return;
  row.scrollIntoView({ block: 'center', behavior: 'smooth' });
  row.classList.remove('flash');
  void row.offsetWidth;
  row.classList.add('flash');
  setTimeout(() => row.classList.remove('flash'), 2200);
}

// ---------- sugestões ----------
async function openSuggest() {
  $('#suggestShade').hidden = false;
  $('#suggest').hidden = false;
  const wait = await mon.suggestWait();
  $('#suggestInfo').textContent = wait ? `Você mandou uma há pouco. Dá pra mandar outra em ${wait} min.` : 'Dá pra mandar 1 sugestão a cada 10 minutos.';
  $('#suggestInfo').className = 'muted tiny';
  $('#suggestGo').disabled = Boolean(wait);
  $('#suggestText').focus();
}
function closeSuggest() {
  $('#suggestShade').hidden = true;
  $('#suggest').hidden = true;
}
async function sendSuggest() {
  const txt = $('#suggestText').value.trim();
  if (txt.length < 5) return toast('Escreve um pouco mais', true);
  $('#suggestGo').disabled = true;
  $('#suggestGo').textContent = 'Enviando…';
  const r = await mon.sendSuggestion(txt);
  $('#suggestGo').textContent = 'Enviar';
  if (!r.ok) {
    $('#suggestGo').disabled = Boolean(r.wait);
    $('#suggestInfo').textContent = r.error;
    $('#suggestInfo').className = 'tiny error';
    return;
  }
  $('#suggestText').value = '';
  closeSuggest();
  toast('Sugestão enviada. Valeu!');
}

function wireApp() {
  setMaxIcon(false);
  $('#suggestBtn').onclick = openSuggest;
  $('#suggestShade').onclick = closeSuggest;
  $('#suggestCancel').onclick = closeSuggest;
  $('#suggestForm').onsubmit = (e) => { e.preventDefault(); if (!$('#suggestGo').disabled) sendSuggest(); };
  drawProfile();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-profile]');
    if (!b) return;
    setProfile(b.dataset.profile);
    if (!$('#profileAsk').hidden) { closeProfileAsk(); toast(`Perfil: ${PROFILES[b.dataset.profile]}`); }
  });
  $('#profileLater').onclick = closeProfileAsk;
  $('#profileShade').onclick = closeProfileAsk;
  $('#wMin').onclick = () => mon.winMin();
  $('#wMax').onclick = () => mon.winMax();
  $('#wClose').onclick = () => mon.winClose();
  mon.winState().then((s) => setMaxIcon(s.max));
  mon.onWinState((s) => setMaxIcon(s.max));

  mon.onSound(chime);
  mon.onAlert((a) => { if (document.hasFocus()) toast(a.title); });
  $('#testSound').onclick = chime;
  $('#prefSound').onchange = (e) => mon.setPrefs({ sound: e.target.checked });
  $('#prefAuto').onchange = (e) => mon.setPrefs({ autostart: e.target.checked });
  $('#prefRemind').onchange = (e) => mon.setPrefs({ remind: e.target.checked });
  $('#seeRemind').onclick = () => { closeDrawer(); openRemind(true); };
  mon.onRemind(() => openRemind(false));
  $('#remindShade').onclick = closeRemind;
  $('#remindClose').onclick = closeRemind;
  $('#remindList').onclick = (e) => {
    const btn = e.target.closest('[data-act]');
    const t = btn && findTask(btn.closest('[data-id]')?.dataset.id);
    if (!t) return;
    if (btn.dataset.act === 'finish') {
      const opt = (state.options[t.boardId] || []).find((o) => o.isDone);
      return opt ? changeStatus(t, opt) : openStatusPop(t, btn);
    }
    if (btn.dataset.act === 'warn') warnBoss(t);
  };

  $('.devs').onclick = (e) => {
    const a = e.target.closest('a[data-url]');
    if (!a) return;
    e.preventDefault();
    mon.openUrl(a.dataset.url);
  };
  $('#checkUpd').onclick = async () => showUpdate(await mon.checkUpdate());
  $('#updGo').onclick = () => mon.installUpdate();
  mon.onUpdateState(showUpdate);
  mon.getUpdate().then(showUpdate);
}

// ---------- lembrete das 18h: tarefas de hoje que ainda não foram finalizadas ----------
const warnedKey = () => 'warned.' + iso(today0());
const warned = () => new Set(JSON.parse(localStorage.getItem(warnedKey()) || '[]'));
const todayOpen = () => state.tasks.filter((t) => t.date === iso(today0()) && !t.status.isDone);
let remindIds = [];

function openRemind(manual) {
  // guarda quem entrou na lista: as que forem finalizadas continuam aparecendo, riscadas
  remindIds = todayOpen().map((t) => t.id);
  if (!remindIds.length) return manual && toast('Nada aberto pra hoje. Dia fechado!');
  for (const k of Object.keys(localStorage)) if (k.startsWith('warned.') && k !== warnedKey()) localStorage.removeItem(k);
  renderRemind();
  $('#remindShade').hidden = false;
  $('#remind').hidden = false;
}
function closeRemind() {
  $('#remindShade').hidden = true;
  $('#remind').hidden = true;
}
function renderRemind() {
  const list = remindIds.map(findTask).filter(Boolean);
  const w = warned();
  const open = list.filter((t) => !t.status.isDone && !w.has(t.id)).length;
  $('#remindTitle').textContent = open ? 'Ainda tem tarefa de hoje aberta' : 'Dia fechado';
  $('#remindSub').textContent = open
    ? `${open === 1 ? 'Falta 1 tarefa' : `Faltam ${open} tarefas`} de hoje. Finalize, ou avise o gestor pra pedir um novo prazo.`
    : 'Tudo resolvido por hoje. Bom descanso!';
  $('#remindList').innerHTML = list
    .map((t) => {
      const p = t.parent ? splitParent(t.parent.name) : null;
      const st = t.status.isDone ? 'done' : w.has(t.id) ? 'warned' : '';
      return `<li class="rm ${st}" data-id="${esc(t.id)}">
        <div class="rm-txt"><b>${esc(t.name)}</b><small>${esc(p ? `${p.title}${p.sub ? ' · ' + p.sub : ''}` : t.boardName)}</small></div>
        <div class="rm-act">${
          st === 'done' ? `<span class="rm-tag ok">${ICON.check}Finalizada</span>`
          : `${st === 'warned' ? `<span class="rm-tag">${ICON.check}Gestor avisado</span>` : `<button class="btn ghost small" data-act="warn" title="Marque depois de falar com o gestor">Já avisei o gestor</button>`}
             <button class="btn primary small" data-act="finish">Finalizar</button>`
        }</div>
      </li>`;
    })
    .join('');
}
// o lembrete fica só aqui no app: nada é escrito no Monday
function warnBoss(t) {
  const w = warned();
  w.add(t.id);
  localStorage.setItem(warnedKey(), JSON.stringify([...w]));
  renderRemind();
}

// ---------- tutorial do token (anima sozinho na tela de login) ----------
// Cada passo: a tela que aparece, a legenda, onde o cursor vai e se ele clica.
const TUT = [
  { s: 'a0', n: 1, cap: 'No Monday, clique na sua foto', to: '.tut-avatar', click: true },
  { s: 'a1', n: 2, cap: 'Vá em Developers', to: '.tut-dev', click: true },
  { s: 'b0', n: 3, cap: 'Abra My access tokens', to: '.tut-tokens', click: true },
  { s: 'b1', n: 3, cap: 'Clique em Show', to: '.tut-show', click: true },
  { s: 'b2', n: 3, cap: 'Agora em Copy', to: '.tut-copy', click: true },
  { s: 'b3', n: 3, cap: 'Token copiado', to: '.tut-copy', wait: 900 },
  { s: 'c0', n: 4, cap: 'Cole aqui no Daily', to: '.tut-input', click: true },
  { s: 'c1', n: 4, cap: 'E clique em Entrar', to: '.tut-go', click: true },
  { s: 'c2', n: 4, cap: 'Pronto!', to: '.tut-go', wait: 1600 },
];
const tutorial = (() => {
  let timers = [];
  let i = 0;
  let on = false;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  function point(sel) {
    const scr = $('#tutScreen');
    const el = $(sel, scr);
    if (!el) return [0, 0];
    const a = scr.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2];
  }
  function step() {
    if (!on) return;
    timers = [];
    const st = TUT[i];
    const tut = $('#tutor');
    tut.dataset.s = st.s;
    $('#tutCap').textContent = st.cap;
    $('#tutNum').textContent = st.n;
    document.querySelectorAll('#howList li').forEach((li) => li.classList.toggle('on', Number(li.dataset.n) === st.n));
    // espera a tela trocar antes de medir onde está o botão
    later(() => {
      const [x, y] = point(st.to);
      $('#tutCursor').style.transform = `translate(${x - 4}px, ${y - 3}px)`;
      if (st.click) {
        later(() => {
          const r = $('#tutRipple');
          r.style.left = x + 'px';
          r.style.top = y + 'px';
          r.classList.remove('go');
          void r.offsetWidth;
          r.classList.add('go');
        }, 820);
      }
    }, 120);
    later(() => { i = (i + 1) % TUT.length; step(); }, st.wait || 1500);
  }
  return {
    start() {
      if (on) return;
      on = true;
      i = 0;
      const scr = $('#tutScreen');
      $('#tutCursor').style.transform = `translate(${scr.clientWidth * 0.45}px, ${scr.clientHeight * 0.7}px)`;
      later(step, 400);
    },
    stop() {
      on = false;
      timers.forEach(clearTimeout);
      timers = [];
    },
  };
})();

wire();
playSplash();
load();
