// ---------- Gestão: a esteira do time ----------
// Liga em Configurações › Gestão. Um quadro só pra olhar: cada demanda é um cartão na etapa em que está
// (Copy, IA, Edição ou Devs), com quem está nela e o prazo. Clicando abre o detalhe. Nada aqui grava no Monday.
const STG = [
  { k: 'cp', n: 'Copy', c: '#c98500', i: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>' },
  { k: 'ia', n: 'IA', c: '#7c4dff', i: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>' },
  { k: 'ed', n: 'Edição', c: '#e0529c', i: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/>' },
  { k: 'dv', n: 'Devs', c: '#2a9fd6', i: '<path d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>' },
];
const STG_BY = Object.fromEntries(STG.map((s) => [s.k, s]));
const stgIcon = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s.i}</svg>`;

const est = {
  data: null,
  loading: false,
  board: localStorage.getItem('est.board') || '',
  person: '',
  due: '', // '' | 'late' | 'today'
  showWait: localStorage.getItem('est.wait') === '1',
  panel: null, // { id }
  timer: null,
};
const gestaoOn = () => localStorage.getItem('gestao') === '1';
const isEsteira = () => gestaoOn() && localStorage.getItem('view') === 'esteira';

// ---------- regras ----------
const started = (s) => !s.status.isDone && s.status.label && !/iniciar|^aguard/i.test(s.status.label.trim());
const isOpen = (s) => !s.status.isDone;
const todayIso = () => iso(today0());

// Em que etapa a demanda está: o grupo do Monday manda quando bate ("Em produção AV" = IA/Edição);
// senão é a etapa mais adiantada que já andou e ainda tem coisa aberta.
function curStage(d) {
  const ks = STG.map((s) => s.k);
  const open = (k) => d.stages[k].some(isOpen);
  const g = d.group.toLowerCase();
  const hint = /dev|p[áa]gina|compliance/.test(g) ? 'dv' : /\bav\b/.test(g) ? (open('ia') ? 'ia' : 'ed') : /copy/.test(g) ? 'cp' : null;
  if (hint && open(hint)) return hint;
  let far = 0;
  ks.forEach((k, i) => { if (d.stages[k].some((s) => s.status.isDone || started(s))) far = i; });
  for (let i = far; i < ks.length; i++) if (open(ks[i])) return ks[i];
  return ks.find(open) || null;
}
// o prazo da demanda é o mais perto da etapa em que ela está
const dueOf = (d) => (d.cur ? d.stages[d.cur] : []).filter((s) => isOpen(s) && s.date).map((s) => s.date).sort()[0] || null;
// quem está na etapa: as pessoas das subtarefas abertas (se tudo foi feito, de todas)
function laneOwners(list) {
  const pick = list.some(isOpen) ? list.filter(isOpen) : list;
  return [...new Set(pick.flatMap((s) => s.owners))];
}
const estPerson = (id) => est.data?.people?.[id] || { name: 'Pessoa' };
// nome da demanda: o título é a primeira parte que diz algo (pula "TDP", "Funil 1", "UPSELL", idioma, loja...)
const GENERIC = /^(tdp|vsl|funil\s*(n[°ºo]?\s*)?\d*|up(sell)?\s*\d*\w?|downsell\s*\d*\w?|dws\s*\d*|leads?|microleads?|\[[^\]]*\].{0,6}|[a-z]{2,3}|digistore|cartpanda|clickbank|buygoods|hub|v\d+)$/i;
function estName(name) {
  const parts = String(name || '').split(/\s+[|I]\s+|\|/).map((x) => x.trim()).filter(Boolean);
  const i = parts.findIndex((x) => !GENERIC.test(x) && x.length > 3);
  const k = i < 0 ? 0 : i;
  return { title: parts[k] || name, sub: parts.filter((_, j) => j !== k).join(' · ') };
}
const boardShort = (n) => String(n || '').replace(/[^\p{L}\p{N}\s[\]()&-]/gu, '').replace(/\s+/g, ' ').trim();
const shortDate = (s) => { const d = parse(s); return `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, '0')}`; };

function duePill(date) {
  if (!date) return '<span class="kb-due none">sem prazo</span>';
  const n = daysBetween(today0(), parse(date));
  if (n < 0) return `<span class="kb-due late">atrasada ${-n}d</span>`;
  return `<span class="kb-due ${n === 0 ? 'today' : ''}">${n === 0 ? 'hoje' : n === 1 ? 'amanhã' : shortDate(date)}</span>`;
}

// ---------- cargo de cada pessoa ----------
// O app descobre sozinho: vale a etapa em que a pessoa mais tem subtarefas (com menos de 3 fica sem cargo).
// Se errar, dá pra corrigir em Configurações › Gestão; a correção fica guardada neste PC.
const roleFix = () => { try { return JSON.parse(localStorage.getItem('est.roles')) || {}; } catch { return {}; } };
function calcRoles(demands) {
  const n = {};
  for (const d of demands) for (const s of STG) for (const x of d.stages[s.k]) for (const id of x.owners) (n[id] ||= {})[s.k] = (n[id][s.k] || 0) + 1;
  est.auto = {};
  for (const id in n) {
    const [k, c] = Object.entries(n[id]).sort((a, b) => b[1] - a[1])[0];
    est.auto[id] = c >= 3 ? k : '';
  }
}
const roleOf = (id) => roleFix()[id] ?? est.auto?.[id] ?? '';
const roleStyle = (id) => `style="--r:${STG_BY[roleOf(id)]?.c || 'var(--faint)'}"`;
// primeiro nome; se tiver outro igual no time, leva a inicial do sobrenome (Lucas B., Lucas X.)
function shortName(id) {
  const [a, ...rest] = estPerson(id).name.trim().split(/\s+/);
  const twin = Object.entries(est.data?.people || {}).some(([o, u]) => o !== id && u.name.trim().split(/\s+/)[0].toLowerCase() === a.toLowerCase());
  return twin && rest.length ? `${a} ${rest.at(-1)[0]}.` : a;
}
// foto com a borda na cor do cargo e o nome em cima
const whoHTML = (id) => `<span class="who" ${roleStyle(id)} title="${esc(estPerson(id).name)}${estPerson(id).off ? ' (conta desativada)' : ''}${roleOf(id) ? ' · ' + esc(STG_BY[roleOf(id)].n) : ''}"><small>${esc(shortName(id))}</small>${avatarHTML(estPerson(id))}</span>`;
const faces = (ids, max = 3) =>
  ids.length ? `<span class="whos">${ids.slice(0, max).map(whoHTML).join('')}${ids.length > max ? `<span class="who more" title="${esc(ids.slice(max).map((id) => estPerson(id).name).join(', '))}"><span class="av more">+${ids.length - max}</span></span>` : ''}</span>` : '<span class="est-nobody">ninguém</span>';
const doneOf = (list) => list.filter((s) => s.status.isDone).length;

// ---------- dados ----------
async function loadEsteira(quiet = false) {
  if (est.loading) return;
  est.loading = true;
  $('#refresh').classList.add('spin');
  if (!quiet && !est.data) renderEsteira();
  try {
    const r = await mon.getEsteira();
    if (r?.loggedIn === false || r?.auth) return showLogin('Seu token parou de funcionar. Cole um novo.');
    if (r?.error) { if (!est.data) est.data = { error: r.error }; else toast(r.error, true); return; }
    for (const d of r.demands || []) {
      for (const st of STG) d.stages[st.k] ||= [];
      d.cur = curStage(d);
    }
    est.data = r;
    calcRoles(r.demands || []);
  } catch (e) {
    if (!est.data) est.data = { error: e.message };
  } finally {
    est.loading = false;
    $('#refresh').classList.remove('spin');
    if (isEsteira()) renderEsteira();
    if (!$('#drawer').hidden && gestaoOn() && est.data?.demands) drawRoles();
  }
}

function setView(v) {
  localStorage.setItem('view', v);
  applyView();
  if (v === 'esteira' && !est.data) loadEsteira();
  if (v !== 'esteira') render();
}
function applyView() {
  const on = gestaoOn();
  $('#viewSeg').hidden = !on;
  const e = isEsteira();
  $('#main').classList.toggle('view-esteira', e);
  $('#esteira').hidden = !e;
  $('#viewSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.view === (e ? 'esteira' : 'mine')));
  $('#search').placeholder = e ? 'Buscar demanda ou pessoa' : 'Buscar tarefa';
  clearInterval(est.timer);
  // com a esteira aberta, atualiza sozinha a cada 5 min
  if (e) est.timer = setInterval(() => { if (isEsteira() && !document.hidden && !est.panel) loadEsteira(true); }, 5 * 60000);
  if (e) renderEsteira();
}

// ---------- desenho ----------
const inBoard = (d) => !est.board || d.boardId === est.board;
const dueHit = (d, k) => { const x = dueOf(d); return Boolean(x) && (k === 'late' ? x < todayIso() : x === todayIso()); };
function estVisible() {
  const q = state.search.trim().toLowerCase();
  return (est.data.demands || []).filter((d) => {
    if (!inBoard(d)) return false;
    if (est.due && (d.wait || !dueHit(d, est.due))) return false;
    if (est.person && !(d.stages[d.cur] || []).some((s) => isOpen(s) && s.owners.includes(est.person))) return false;
    if (q) {
      const names = laneOwners(Object.values(d.stages).flat()).map((id) => estPerson(id).name).join(' ');
      if (!`${d.name} ${d.group} ${names}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

function cardHTML(d) {
  const p = estName(d.name);
  const cur = d.stages[d.cur] || [];
  // um traço por etapa que a demanda tem: cheio = feito
  const segs = STG.filter((s) => d.stages[s.k].length).map((s) => {
    const l = d.stages[s.k];
    return `<i class="${s.k === d.cur && !d.wait ? 'on' : ''}" title="${esc(s.n)}: ${doneOf(l)}/${l.length} feitas"><u style="width:${Math.round((doneOf(l) / l.length) * 100)}%"></u></i>`;
  }).join('');
  return `<button class="kb-card" data-d="${esc(d.id)}">
    <b title="${esc(d.name)}">${esc(p.title)}</b>
    ${p.sub ? `<small>${esc(p.sub)}</small>` : ''}
    <span class="kb-segs">${segs}</span>
    <span class="kb-foot"><span class="kb-when">${d.wait ? '' : duePill(dueOf(d))}<span class="kb-n">${doneOf(cur)} de ${cur.length} feitas</span></span>${faces(laneOwners(cur))}</span>
  </button>`;
}

function renderEsteira() {
  const root = $('#esteira');
  if (!root || !isEsteira()) return;
  const D = est.data;
  if (!D) {
    root.innerHTML = `<div class="kb"><div class="kb-cols" style="--n:4">${'<div class="skeleton" style="height:100%"></div>'.repeat(4)}</div><p class="est-loading muted tiny">Montando a esteira do time… (leva uns segundos)</p></div>`;
    return;
  }
  if (D.error) {
    root.innerHTML = `<div class="empty-state"><h2>Não deu pra carregar a esteira</h2><p>${esc(D.error)}</p><button class="btn primary" data-est="reload">Tentar de novo</button></div>`;
    return;
  }
  if (D.needBoards) {
    root.innerHTML = `<div class="empty-state"><h2>Escolha os quadros da esteira</h2><p>Em Configurações › Gestão, marque os quadros de produção.</p><button class="btn primary" data-act="boards">Abrir configurações</button></div>`;
    return;
  }
  const all = D.demands || [];
  const boards = [...new Map(all.map((d) => [d.boardId, d.boardName])).entries()];
  if (est.board && !boards.some(([id]) => id === est.board)) est.board = '';
  const run = all.filter((d) => !d.wait && inBoard(d));
  const waitN = all.filter((d) => d.wait && inBoard(d)).length;
  const lateN = run.filter((d) => dueHit(d, 'late')).length;
  const todayN = run.filter((d) => dueHit(d, 'today')).length;
  const list = estVisible();
  const byDue = (a, b) => (dueOf(a) || '9999').localeCompare(dueOf(b) || '9999') || natural(a.name, b.name);

  const pers = est.person ? estPerson(est.person) : null;
  const flt = (k, n, one, many) => (n || est.due === k ? `<button class="kb-f ${k} ${est.due === k ? 'on' : ''}" data-due="${k}"><b>${n}</b> ${n === 1 ? one : many}</button>` : '');
  const top = `<div class="kb-top">
      <h2><em>${run.length}</em> ${run.length === 1 ? 'demanda' : 'demandas'} rodando</h2>
      ${flt('late', lateN, 'atrasada', 'atrasadas')}${flt('today', todayN, 'pra hoje', 'pra hoje')}
      <div class="spacer"></div>
      ${boards.length > 1 ? `<button class="btn ghost small kb-pick" data-est="boards">${esc(est.board ? boardShort(boards.find(([id]) => id === est.board)[1]) : 'Todos os quadros')} ▾</button>` : ''}
      ${pers
        ? `<span class="chip est-pchip" ${roleStyle(est.person)}>${avatarHTML(pers)}${esc(pers.name.split(' ')[0])}<button data-est="noperson" title="Tirar filtro">×</button></span>`
        : `<button class="btn ghost small kb-pick" data-est="person">Pessoa ▾</button>`}
      ${waitN ? `<label class="switch"><input type="checkbox" data-est="wait" ${est.showWait ? 'checked' : ''}><span></span>Aguardando (${waitN})</label>` : ''}
    </div>`;

  const filtered = est.person || est.due || state.search;
  const col = (k, n, c, icon, items) => `<section class="kb-col" style="--c:${c}">
      <header>${icon}<b>${n}</b><span>${items.length}</span></header>
      <div class="kb-list" data-col="${k}">${items.map(cardHTML).join('') || `<p class="kb-none">${filtered ? 'Nada com esse filtro' : 'Nada aqui agora'}</p>`}</div>
    </section>`;
  const cols = STG.map((s) => col(s.k, s.n, s.c, stgIcon(s), list.filter((d) => !d.wait && d.cur === s.k).sort(byDue)));
  if (est.showWait && waitN) cols.unshift(col('wait', 'Aguardando', 'var(--muted)', ICON.clock, list.filter((d) => d.wait).sort((a, b) => natural(a.name, b.name))));

  // guarda onde cada coluna estava rolada (a tela se atualiza sozinha)
  const pos = Object.fromEntries([...root.querySelectorAll('.kb-list')].map((x) => [x.dataset.col, x.scrollTop]));
  const left = $('.kb-cols', root)?.scrollLeft || 0;
  root.innerHTML = `<div class="kb">${top}<div class="kb-cols" style="--n:${cols.length}">${cols.join('')}</div>
    ${D.errors?.length ? `<p class="est-err">Alguns quadros não carregaram: ${esc(D.errors.join(' | '))}</p>` : ''}</div>`;
  root.querySelectorAll('.kb-list').forEach((x) => (x.scrollTop = pos[x.dataset.col] || 0));
  if ($('.kb-cols', root)) $('.kb-cols', root).scrollLeft = left;
}

// ---------- detalhe da demanda (só leitura) ----------
function openPanel(id) {
  const d = est.data?.demands?.find((x) => x.id === id);
  if (!d) return;
  est.panel = { id };
  const p = estName(d.name);
  const sub = (x) => `<li class="${x.status.isDone ? 'done' : ''}">
      <span class="est-st" style="--c:${esc(x.status.color)}"></span>
      <span class="est-sn">${esc(x.name)}<small>${esc(x.status.label || 'Sem status')}</small></span>
      ${x.status.isDone ? '' : duePill(x.date)}${faces(x.owners)}
      ${x.url ? `<button class="est-open" data-open="${esc(x.url)}" title="Abrir no Monday">${ICON.ext}</button>` : ''}</li>`;
  const stage = (s) => {
    const l = d.stages[s.k];
    if (!l.length) return '';
    const n = doneOf(l);
    return `<details class="kb-stage" style="--c:${s.c}" ${s.k === d.cur ? 'open' : ''}>
      <summary>${stgIcon(s)}<b>${esc(s.n)}</b>${s.k === d.cur && !d.wait ? '<em>está aqui</em>' : ''}<span class="spacer"></span>${n === l.length ? `<span class="kb-ok">${ICON.check}Feito</span>` : `<small>${n}/${l.length} feitas</small>`}${faces(laneOwners(l))}</summary>
      <ul class="est-subs">${[...l].sort((a, b) => Number(a.status.isDone) - Number(b.status.isDone) || (a.date || '9999').localeCompare(b.date || '9999')).map(sub).join('')}</ul>
    </details>`;
  };
  $('#estPanel').innerHTML = `
    <header>
      <div class="est-ph"><small class="muted">${esc(boardShort(d.boardName))} · ${esc(d.group)}</small><span class="spacer"></span><button class="sel-x" data-p="close" title="Fechar (Esc)">×</button></div>
      <h2 title="${esc(d.name)}">${esc(p.title)}</h2>
      <p class="muted tiny">${esc(p.sub)}</p>
    </header>
    <div class="est-pbody">${STG.map(stage).join('')}</div>
    ${d.url ? `<footer><button class="btn ghost small" data-open="${esc(d.url)}">Abrir no Monday</button></footer>` : ''}`;
  $('#estShade').hidden = false;
  $('#estPanel').hidden = false;
}
function closePanel() {
  est.panel = null;
  $('#estShade').hidden = true;
  $('#estPanel').hidden = true;
}

function openBoardPop(anchor) {
  const boards = [...new Map((est.data.demands || []).map((d) => [d.boardId, d.boardName])).entries()];
  const pop = $('#pop');
  pop.innerHTML = [['', 'Todos os quadros'], ...boards].map(([id, n]) => `<button data-id="${esc(id)}"><span>${esc(boardShort(n))}</span></button>`).join('');
  placePop(pop, anchor, 'list');
  pop.onclick = (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    pop.hidden = true;
    est.board = b.dataset.id;
    localStorage.setItem('est.board', est.board);
    renderEsteira();
  };
}
// escolher uma pessoa: separadas por cargo (serve de legenda das cores)
const byRole = (ids) => [...STG, { k: '', n: 'Sem cargo', c: 'var(--faint)' }].map((s) => ({ s, ids: ids.filter((id) => roleOf(id) === s.k).sort((a, b) => natural(estPerson(a).name, estPerson(b).name)) })).filter((x) => x.ids.length);
function openPersonPop(anchor) {
  const ids = [...new Set((est.data.demands || []).filter((d) => est.showWait || !d.wait).flatMap((d) => (d.stages[d.cur] || []).filter(isOpen).flatMap((s) => s.owners)))];
  const pop = $('#pop');
  pop.innerHTML = byRole(ids).map(({ s, ids: l }) => `<p class="est-role" style="--r:${s.c}">${esc(s.n)}</p>${l.map((id) => `<button data-id="${esc(id)}" ${roleStyle(id)}>${avatarHTML(estPerson(id))}<span>${esc(estPerson(id).name)}</span></button>`).join('')}`).join('')
    || '<p class="pop-note">Ninguém marcado nas subtarefas abertas.</p>';
  placePop(pop, anchor, 'list est-ppop');
  pop.onclick = (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    pop.hidden = true;
    est.person = b.dataset.id;
    renderEsteira();
  };
}

// lista de cargos nas configurações: dá pra trocar o cargo de quem o app errou
function drawRoles() {
  const el = $('#gestaoRoles');
  if (!est.data?.demands) {
    el.innerHTML = '<p class="muted tiny">Carregando o time…</p>';
    if (!est.loading) loadEsteira(true);
    return;
  }
  const ids = Object.keys(est.auto || {}).filter((id) => est.data.people[id]);
  el.innerHTML = byRole(ids).flatMap(({ ids: l }) => l).map((id) => `<label class="role-row" ${roleStyle(id)}>${avatarHTML(estPerson(id))}<span>${esc(estPerson(id).name)}</span>
    <select data-role="${esc(id)}">${[...STG, { k: '', n: 'Sem cargo' }].map((s) => `<option value="${s.k}" ${roleOf(id) === s.k ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label>`).join('') || '<p class="muted tiny">Ninguém nas demandas ainda.</p>';
}

// ---------- Configurações › Gestão ----------
let gBoards = [];
let gSel = new Set();
async function drawGestaoSettings() {
  const on = gestaoOn();
  $('#prefGestao').checked = on;
  $('#gestaoBoardsWrap').hidden = !on;
  if (!on) return;
  drawRoles();
  if (!gBoards.length) {
    $('#gestaoBoards').innerHTML = '<p class="muted" style="padding:10px">Carregando quadros…</p>';
    try {
      const r = await mon.gestaoBoards();
      gBoards = r.boards || [];
      gSel = new Set((r.selected || []).map(String));
    } catch (e) {
      return ($('#gestaoBoards').innerHTML = `<p class="error" style="padding:10px">${esc(e.message)}</p>`);
    }
  }
  const q = $('#gestaoSearch').value.trim().toLowerCase();
  // os marcados primeiro: a lista toda é comprida
  const list = gBoards.filter((b) => !inactive(b) && (!q || b.name.toLowerCase().includes(q)));
  list.sort((a, b) => Number(gSel.has(String(b.id))) - Number(gSel.has(String(a.id))));
  $('#gestaoBoards').innerHTML =
    list.slice(0, q ? 80 : 12).map((b) => `<label class="board-item"><input type="checkbox" value="${esc(b.id)}" ${gSel.has(String(b.id)) ? 'checked' : ''}>${esc(b.name)}</label>`).join('') ||
    '<p class="muted" style="padding:10px">Nenhum quadro encontrado.</p>';
}

function wireGestao() {
  $('#viewSeg').onclick = (e) => {
    const v = e.target.closest('button')?.dataset.view;
    if (v) setView(v);
  };
  $('#prefGestao').onchange = (e) => {
    localStorage.setItem('gestao', e.target.checked ? '1' : '0');
    if (e.target.checked) {
      localStorage.setItem('view', 'esteira');
      toast('Modo gestão ligado. A esteira abre no topo, em "Esteira".');
    } else localStorage.setItem('view', 'mine');
    drawGestaoSettings();
    applyView();
    if (isEsteira() && !est.data) loadEsteira();
    if (!isEsteira()) render();
  };
  $('#gestaoRoles').onchange = (e) => {
    const id = e.target.dataset.role;
    if (!id) return;
    const fix = roleFix();
    if (e.target.value === (est.auto?.[id] ?? '')) delete fix[id]; // voltou pro que o app achou
    else fix[id] = e.target.value;
    localStorage.setItem('est.roles', JSON.stringify(fix));
    e.target.closest('.role-row').style.setProperty('--r', STG_BY[e.target.value]?.c || 'var(--faint)');
    renderEsteira();
  };
  $('#gestaoSearch').oninput = () => drawGestaoSettings();
  $('#gestaoBoards').onchange = async (e) => {
    if (e.target.type !== 'checkbox') return;
    e.target.checked ? gSel.add(e.target.value) : gSel.delete(e.target.value);
    await mon.saveGestaoBoards([...gSel]);
    est.data = null; // recarrega com os quadros novos
    if (isEsteira()) loadEsteira();
  };

  $('#esteira').addEventListener('click', (e) => {
    const t = e.target;
    const card = t.closest('[data-d]');
    if (card) return openPanel(card.dataset.d);
    const due = t.closest('[data-due]')?.dataset.due;
    if (due) { est.due = est.due === due ? '' : due; return renderEsteira(); }
    const b = t.closest('[data-est]');
    const a = b?.dataset.est;
    if (a === 'person') return openPersonPop(b);
    if (a === 'boards') return openBoardPop(b);
    if (a === 'reload') { est.data = null; return loadEsteira(); }
    if (a === 'noperson') { est.person = ''; renderEsteira(); }
  });
  $('#esteira').addEventListener('change', (e) => {
    if (e.target.dataset.est !== 'wait') return;
    est.showWait = e.target.checked;
    localStorage.setItem('est.wait', est.showWait ? '1' : '0');
    renderEsteira();
  });
  $('#estShade').onclick = closePanel;
  $('#estPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-p], [data-open]');
    if (!b) return;
    if (b.dataset.open) return mon.openUrl(b.dataset.open);
    closePanel();
  });
  applyView();
  if (isEsteira()) loadEsteira();
}
