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
  if (!t.date) return { txt: 'Sem prazo', cls: '' };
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
    if (state.filter && state.filter !== 'late' && state.filter !== 'next' && t.date !== state.filter) return false;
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
  $('#groupSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.g === state.groupBy));
  $('#hideDone').checked = state.hideDone;

  const chip = $('#filterChip');
  if (!state.filter) chip.innerHTML = '';
  else {
    const label = state.filter === 'late' ? 'Atrasadas' : state.filter === 'next' ? 'Semana que vem' : (() => { const d = parse(state.filter); return `${DOW_LONG[dowIdx(d)]}, ${d.getDate()}`; })();
    chip.innerHTML = `<span class="chip">${esc(label)}<button data-act="clear" title="Tirar filtro">×</button></span>`;
  }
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

function rowHTML(t, withContext) {
  const due = dueInfo(t);
  const n = splitName(t.name);
  const ctx = withContext && t.parent ? `<span class="ctx">${esc(splitParent(t.parent.name).title)}${splitParent(t.parent.name).sub ? ' · ' + esc(splitParent(t.parent.name).sub) : ''}</span>` : '';
  const tip = t.status.isDone ? 'Feita' : isStart(t) && progressOpt(t) ? `Começar (vai pra ${progressOpt(t).label})` : 'Marcar como feita';
  return `<li class="row${t.status.isDone ? ' done' : ''}${isDoing(t) ? ' doing' : ''}${isLate(t) ? ' is-late' : ''}${state.sel.has(t.id) ? ' sel' : ''}" data-id="${esc(t.id)}">
    <button class="check" data-act="done" title="${state.selecting ? 'Selecionar' : esc(tip)}">${ICON.check}</button>
    <div class="name" title="${esc(t.name)}">${n.pre ? `<span class="pre">${esc(n.pre)}</span>` : ''}${esc(n.main)}${ctx}</div>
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
      return `<article class="card${state.closed.has(g.key) ? ' closed' : ''}" data-key="${esc(g.key)}">
        <header data-act="toggle">
          <div class="eyebrow">${p.funnel ? `<span class="funnel">${esc(p.funnel)}</span><span class="sep">·</span>` : ''}<span class="board">${esc(g.boardName)}${g.parent?.group ? ' · ' + esc(g.parent.group) : ''}</span></div>
          <h2>${esc(p.title)}${p.sub ? ` <span class="sub">· ${esc(p.sub)}</span>` : ''}</h2>
          ${p.tags.length ? `<div class="tags">${p.tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
          ${linksHTML(g)}
          <div class="progress">${ring(done, mine.length)}<div class="txt"><b>${done}/${mine.length}</b>feitas</div></div>
        </header>
        <ul class="rows">${items.map((t) => rowHTML(t, false)).join('')}</ul>
      </article>`;
    })
    .join('')}</div>`;
}

function renderByDay(list) {
  const s = iso(weekStart(state.weekOffset));
  const sections = [];
  const late = list.filter((t) => t.date && t.date < s);
  if (late.length) sections.push({ title: 'Atrasadas', sub: 'de antes desta semana', items: late, cls: 'late' });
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
        <article class="card"><ul class="rows">${[...sec.items].sort((a, b) => natural(a.parent?.name || '', b.parent?.name || '')).map((t) => rowHTML(t, true)).join('')}</ul></article>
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
  const done = week.filter((t) => t.status.isDone).length;
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  let title;
  if (state.weekOffset !== 0) title = `Semana com <em>${plural(week.filter(pending).length, 'tarefa', 'tarefas')}</em> pra fazer.`;
  else if (!today && !tomorrow) title = late ? `Nada pra hoje, mas tem <em>${plural(late, 'atrasada', 'atrasadas')}</em>.` : 'Nada pra hoje nem amanhã. <em>Dia livre!</em>';
  else title = `Você tem <em>${plural(today, 'tarefa', 'tarefas')} hoje</em><br>e ${tomorrow} pra amanhã.`;
  $('#helloTitle').innerHTML = title;
  const stat = (icon, n, label, cls, act) =>
    `<button class="stat ${cls}" data-stat="${act}"><span class="si"><svg><use href="#${icon}"/></svg></span><span><b>${n}</b><small>${label}</small></span></button>`;
  $('#stats').innerHTML =
    (state.weekOffset === 0 ? stat('i-today', today, 'Hoje', '', 'today') : '') +
    (late ? stat('i-alert', late, late === 1 ? 'Atrasada' : 'Atrasadas', 'late', 'late') : '') +
    stat('i-list', week.filter(pending).length, 'Pra fazer', '', 'all') +
    stat('i-done', `${done}/${week.length}`, 'Feitas', '', 'done');
  $('#countInfo').innerHTML = `<b>${visibleTasks().length}</b> tarefas na lista`;
}

function render() {
  renderHeader();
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
  state.updatedAt = data.updatedAt;
  showMain();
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
  if (opt.isDone && !t.status.isDone && (t.timeCol || t.linkCol)) return openFinish(t, opt);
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
function openFinish(t, opt) {
  finishing = { t, opt };
  const p = t.parent ? splitParent(t.parent.name) : null;
  $('#finishTask').textContent = t.name;
  $('#finishCtx').textContent = p ? `${p.title}${p.sub ? ' · ' + p.sub : ''}` : t.boardName;
  $('#fTimeWrap').hidden = !t.timeCol;
  $('#fLinkWrap').hidden = !t.linkCol;
  $('#fTime').value = t.seconds ? fmtSecs(t.seconds) : '';
  $('#fLink').value = t.link || '';
  $('#fFolder').hidden = !t.folder;
  $('#fFolder').dataset.url = t.folder || '';
  $('#fMockup').hidden = !t.mockup;
  $('#fMockup').dataset.url = t.mockup || '';
  $('#finishStatus').textContent = opt.label;
  $('#finishStatus').style.setProperty('--c', opt.color);
  updateFinish();
  $('#finishShade').hidden = false;
  $('#finish').hidden = false;
  (t.timeCol ? $('#fTime') : $('#fLink')).focus();
}
function closeFinish() {
  finishing = null;
  $('#finishShade').hidden = true;
  $('#finish').hidden = true;
}
function updateFinish() {
  if (!finishing) return;
  const { t } = finishing;
  const secs = parseTime($('#fTime').value);
  const hint = $('#fTimeHint');
  if (secs === null) { hint.textContent = 'Ex.: 2:50 (min:seg), 3 (minutos) ou 170s'; hint.className = 'hint'; }
  else if (Number.isNaN(secs) || secs <= 0) { hint.textContent = 'Não entendi. Use 2:50, 3 ou 170s'; hint.className = 'hint bad'; }
  else { hint.textContent = `= ${secs} segundos`; hint.className = 'hint good'; }
  const url = $('#fLink').value.trim();
  $('#fLinkHint').textContent = url && !okUrl(url) ? 'Cole o link inteiro (começando com https://)' : '';
  const timeOk = !t.timeCol || (secs > 0 && !Number.isNaN(secs));
  const linkOk = !t.linkCol || okUrl(url);
  $('#finishGo').disabled = !(timeOk && linkOk);
}
async function submitFinish(skip) {
  if (!finishing) return;
  const { t, opt } = finishing;
  const secs = skip ? null : parseTime($('#fTime').value);
  const url = skip ? '' : $('#fLink').value.trim();
  closeFinish();
  const before = { status: { ...t.status }, seconds: t.seconds, link: t.link };
  t.status = { label: opt.label, index: opt.index, color: opt.color, isDone: opt.isDone };
  if (secs > 0) t.seconds = secs;
  if (okUrl(url)) t.link = url;
  render();
  const res = await mon.finish({
    boardId: t.boardId, itemId: t.id, statusCol: t.statusCol, index: opt.index,
    timeCol: t.timeCol, seconds: secs, linkCol: t.linkCol, url: okUrl(url) ? url : '', linkText: t.name,
  });
  if (!res.ok) {
    Object.assign(t, before);
    render();
    return toast(`Não deu pra concluir: ${res.error}`, true);
  }
  toast(secs > 0 ? `Feita! Tempo: ${secs}s` : 'Feita!');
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
    ids.slice(a, b + 1).forEach((x) => state.sel.add(x));
  } else state.sel.has(id) ? state.sel.delete(id) : state.sel.add(id);
  state.lastSel = id;
  updateSel();
}
// atualiza só as marcas e a barra, sem redesenhar a lista
function updateSel() {
  for (const id of [...state.sel]) if (!findTask(id)) state.sel.delete(id);
  document.querySelectorAll('#list .row').forEach((r) => r.classList.toggle('sel', state.sel.has(r.dataset.id)));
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
async function bulkStatus(pick) {
  const jobs = [...state.sel].map(findTask).filter(Boolean).map((t) => ({ t, opt: pick(t), before: { ...t.status } })).filter((j) => j.opt && j.opt.index !== Number(j.t.status.index));
  if (!jobs.length) return toast('Nada pra mudar nessas');
  for (const j of jobs) j.t.status = { label: j.opt.label, index: j.opt.index, color: j.opt.color, isDone: j.opt.isDone };
  state.sel.clear();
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
async function openDrawer() {
  $('#shade').hidden = false;
  $('#drawer').hidden = false;
  loadAppPrefs();
  $('#boardList').innerHTML = '<p class="muted" style="padding:10px">Carregando quadros…</p>';
  try {
    const { boards, selected } = await mon.listBoards();
    boardsCache = boards;
    boardSel = new Set(selected);
    drawBoards();
  } catch (e) {
    $('#boardList').innerHTML = `<p class="error" style="padding:10px">${esc(e.message)}</p>`;
  }
}
function drawBoards() {
  const sel = boardSel;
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
          list.map((b) => `<label class="board-item"><input type="checkbox" value="${esc(b.id)}" ${sel.has(b.id) ? 'checked' : ''}>${esc(b.name)}</label>`).join('')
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
  $('#refresh').onclick = load;
  $('#settings').onclick = openDrawer;
  $('#styleSeg').onclick = (e) => { const v = e.target.closest('button')?.dataset.style; if (v) setPref('style', v); };
  $('#themeSeg').onclick = (e) => { const v = e.target.closest('button')?.dataset.theme; if (v) setPref('theme', v); };
  $('#colorSwatches').onclick = (e) => { const v = e.target.closest('button')?.dataset.color; if (v) setPref('color', v); };
  $('#stats').onclick = (e) => {
    const a = e.target.closest('[data-stat]')?.dataset.stat;
    if (!a) return;
    if (a === 'today') state.filter = state.filter === iso(today0()) ? null : iso(today0());
    if (a === 'late') state.filter = state.filter === 'late' ? null : 'late';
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
    // seleção: no modo "Selecionar várias", ou com Ctrl/Shift + clique em qualquer tarefa
    const row = e.target.closest('.row');
    if (row && (state.selecting || e.ctrlKey || e.metaKey || e.shiftKey) && !e.target.closest('[data-act="status"],[data-act="open"],[data-act="link"]')) {
      e.preventDefault();
      return toggleSel(row.dataset.id, e.shiftKey);
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'selAll') {
      e.stopPropagation();
      const ids = [...btn.closest('.card').querySelectorAll('.row:not(.done)')].map((r) => r.dataset.id);
      const all = ids.every((id) => state.sel.has(id));
      ids.forEach((id) => (all ? state.sel.delete(id) : state.sel.add(id)));
      return updateSel();
    }
    if (act === 'docs') {
      e.stopPropagation();
      const g = btn.closest('.card');
      const t = state.tasks.find((x) => x.id === g.querySelector('.row')?.dataset.id);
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
    const t = findTask(btn.closest('.row')?.dataset.id);
    if (!t) return;
    if (act === 'open' && t.url) mon.openUrl(t.url);
    if (act === 'link' && t.link) mon.openUrl(t.link);
    if (act === 'status') { e.stopPropagation(); openStatusPop(t, btn); }
    if (act === 'done') {
      if (t.status.isDone) { e.stopPropagation(); return openStatusPop(t, btn); }
      const prog = progressOpt(t);
      if (isStart(t) && prog) return changeStatus(t, prog);
      const opt = (state.options[t.boardId] || []).find((o) => o.isDone);
      if (!opt) { e.stopPropagation(); return openStatusPop(t, btn); }
      changeStatus(t, opt);
    }
  };

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#pop, [data-act="status"], [data-act="done"], [data-act="docs"], #selStatus')) $('#pop').hidden = true;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#pop').hidden) return ($('#pop').hidden = true);
      closeDrawer();
      if (finishing) closeFinish();
      else if (!$('#remind').hidden) closeRemind();
      else if (state.selecting) setSelecting(false);
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'r') { e.preventDefault(); load(); }
  });
  $('#list').addEventListener('scroll', () => ($('#pop').hidden = true));

  $('#boardSearch').oninput = () => drawBoards();
  $('#boardList').onchange = (e) => {
    if (e.target.type !== 'checkbox') return;
    e.target.checked ? boardSel.add(e.target.value) : boardSel.delete(e.target.value);
  };
  $('#shade').onclick = closeDrawer;
  $('#cancelBoards').onclick = closeDrawer;
  $('#saveBoards').onclick = async () => {
    const ids = [...boardSel];
    if (!ids.length) return toast('Marque pelo menos um quadro', true);
    await mon.saveBoards(ids);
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

function wireApp() {
  setMaxIcon(false);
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
