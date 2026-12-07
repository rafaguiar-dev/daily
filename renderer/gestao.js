// ---------- Gestão: a esteira do time ----------
// Liga em Configurações › Gestão. Cada demanda vira uma linha dividida em Copy, IA, Edição e Devs:
// quem está em cada etapa, quanto já foi feito e a barra do prazo. Clicando numa etapa dá pra
// colocar ou tirar pessoas das subtarefas (grava no Monday, na coluna Responsável).
const STG = [
  { k: 'cp', n: 'Copy', c: '#eab308', i: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>' },
  { k: 'ia', n: 'IA', c: '#f97316', i: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>' },
  { k: 'ed', n: 'Edição', c: '#ef4444', i: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/>' },
  { k: 'dv', n: 'Devs', c: '#3b82f6', i: '<path d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>' },
];
const STG_BY = Object.fromEntries(STG.map((s) => [s.k, s]));
const stgIcon = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s.i}</svg>`;
const EST_DAYS = 21; // 3 semanas: a passada, esta e a próxima
const LEFT_W = 450; // coluna fixa da esquerda (demanda + etapas)

const est = {
  data: null,
  loading: false,
  board: localStorage.getItem('est.board') || '',
  stage: '',
  person: '',
  offset: 0,
  showWait: localStorage.getItem('est.wait') === '1',
  panel: null, // { id, k, sel:Set, picking, confirm }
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
function laneKind(d, k) {
  if (!d.stages[k].some(isOpen)) return 'done';
  const i = STG.findIndex((s) => s.k === k);
  const c = STG.findIndex((s) => s.k === d.cur);
  return i < c ? 'past' : i === c ? 'active' : 'next';
}
const lateIn = (list) => list.filter((s) => isOpen(s) && s.date && s.date < todayIso());
// atrasada só conta na etapa atual e nas próximas: o que sobrou aberto numa etapa que já passou é esquecimento
const laneLate = (d, k) => (['active', 'next'].includes(laneKind(d, k)) ? lateIn(d.stages[k]) : []);
const demandLate = (d) => STG.reduce((n, s) => n + laneLate(d, s.k).length, 0);
const stageIdx = (d) => (d.cur ? STG.findIndex((s) => s.k === d.cur) : 9);
const nextDue = (d) => (d.cur ? d.stages[d.cur] : []).filter((s) => isOpen(s) && s.date).map((s) => s.date).sort()[0] || '9999';
// quem está na etapa: as pessoas das subtarefas abertas (se tudo foi feito, de todas)
function laneOwners(list) {
  const pick = list.some(isOpen) ? list.filter(isOpen) : list;
  return [...new Set(pick.flatMap((s) => s.owners))];
}
const estPerson = (id) => est.data?.people?.[id] || est.data?.team?.find((u) => u.id === id) || { name: 'Pessoa' };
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
  } catch (e) {
    if (!est.data) est.data = { error: e.message };
  } finally {
    est.loading = false;
    $('#refresh').classList.remove('spin');
    if (isEsteira()) renderEsteira();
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
function estVisible() {
  const q = state.search.trim().toLowerCase();
  return (est.data.demands || []).filter((d) => {
    if (est.board && d.boardId !== est.board) return false;
    if (est.stage && (d.wait || d.cur !== est.stage)) return false;
    if (est.person && !Object.values(d.stages).flat().some((s) => isOpen(s) && s.owners.includes(est.person))) return false;
    if (q) {
      const names = laneOwners(Object.values(d.stages).flat()).map((id) => estPerson(id).name).join(' ');
      if (!`${d.name} ${d.group} ${names}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

function renderEsteira() {
  const root = $('#esteira');
  if (!root || !isEsteira()) return;
  const D = est.data;
  if (!D) {
    root.innerHTML = `<div class="est-wrap"><div class="skeleton" style="height:110px"></div><div class="skeleton" style="height:420px"></div><p class="est-loading muted tiny">Montando a esteira do time… (lê as subtarefas de cada demanda, leva uns segundos)</p></div>`;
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
  const run = all.filter((d) => !d.wait);
  const waitN = all.length - run.length;
  const byStage = Object.fromEntries(STG.map((s) => [s.k, run.filter((d) => d.cur === s.k).length]));
  const lateN = run.reduce((n, d) => n + demandLate(d), 0);
  const boards = [...new Map(all.map((d) => [d.boardId, d.boardName])).entries()];

  // janela de 4 semanas (começa na segunda da semana passada)
  const w0 = addDays(weekStart(0), -7 + est.offset * 7);
  const days = Array.from({ length: EST_DAYS }, (_, i) => addDays(w0, i));
  const first = iso(days[0]);
  const last = iso(days[EST_DAYS - 1]);
  const avail = Math.max(600, ($('#esteira').clientWidth || 1200) - 50 - LEFT_W);
  const dw = Math.max(26, Math.floor(avail / EST_DAYS));
  const col = (s) => daysBetween(days[0], parse(s));

  const list = estVisible();
  // na ordem da esteira (Copy → IA → Edição → Devs); dentro de cada etapa, o prazo mais perto primeiro
  const running = list.filter((d) => !d.wait).sort((a, b) => stageIdx(a) - stageIdx(b) || nextDue(a).localeCompare(nextDue(b)) || natural(a.name, b.name));
  const waiting = list.filter((d) => d.wait).sort((a, b) => natural(a.name, b.name));

  const stat = (s) =>
    `<button class="stat est-stat ${est.stage === s.k ? 'on' : ''}" data-est-stage="${s.k}" style="--sc:${s.c}" title="Demandas que estão em ${s.n} agora">
      <span class="si">${stgIcon(s)}</span><span><b>${byStage[s.k]}</b><small>${s.n}</small></span></button>`;
  const hero = `<section class="hello est-hero">
      <div class="blob"></div>
      <div class="hi"><small>Esteira do time · ${boards.length} ${boards.length === 1 ? 'quadro' : 'quadros'}</small>
        <h2><em>${run.length} ${run.length === 1 ? 'demanda' : 'demandas'}</em> rodando<br>${lateN ? `e ${lateN} ${lateN === 1 ? 'subtarefa atrasada' : 'subtarefas atrasadas'}` : 'e nada atrasado'}</h2></div>
      <div class="stats">${STG.map(stat).join('')}</div>
    </section>`;

  const pers = est.person ? estPerson(est.person) : null;
  const tools = `<div class="toolbar est-tools">
      <div class="seg">${[['', 'Todos'], ...boards].map(([id, n]) => `<button data-est-board="${esc(id)}" class="${est.board === id ? 'on' : ''}">${esc(boardShort(n))}</button>`).join('')}</div>
      ${pers
        ? `<span class="chip est-pchip">${avatarHTML(pers)}${esc(pers.name.split(' ')[0])}<button data-est="noperson" title="Tirar filtro">×</button></span>`
        : `<button class="btn ghost small est-pbtn" data-est="person">Filtrar por pessoa ▾</button>`}
      ${est.stage ? `<span class="chip" style="--acc:${STG_BY[est.stage].c}">Em ${esc(STG_BY[est.stage].n)}<button data-est="nostage" title="Tirar filtro">×</button></span>` : ''}
      ${waitN ? `<label class="switch"><input type="checkbox" data-est="wait" ${est.showWait ? 'checked' : ''}><span></span>Aguardando (${waitN})</label>` : ''}
      <div class="spacer"></div>
      <div class="est-nav">
        <button class="icon-btn" data-est="prev" title="Semana anterior">${ICON.left}</button>
        <button class="btn ghost small" data-est="today" ${est.offset ? '' : 'disabled'}>Hoje</button>
        <button class="icon-btn" data-est="next" title="Próxima semana">${ICON.right}</button>
      </div>
    </div>`;

  // cabeçalho dos dias
  let head = '<div class="est-weeks">';
  for (let w = 0; w < EST_DAYS / 7; w++) {
    const a = days[w * 7];
    const z = days[w * 7 + 6];
    head += `<span style="width:${dw * 7}px">${a.getDate()} ${MES[a.getMonth()]} – ${z.getDate()} ${MES[z.getMonth()]}</span>`;
  }
  head += '</div><div class="est-dnums">';
  for (const d of days) {
    const t = iso(d) === todayIso();
    head += `<span class="${t ? 'today' : ''} ${d.getDay() % 6 ? '' : 'we'}" style="width:${dw}px"><small>${DOW[dowIdx(d)][0]}</small>${d.getDate()}</span>`;
  }
  head += '</div>';

  // fundo: fins de semana e hoje
  let ov = '';
  days.forEach((d, i) => {
    if (!(d.getDay() % 6)) ov += `<i class="we" style="left:${i * dw}px;width:${dw}px"></i>`;
    if (iso(d) === todayIso()) ov += `<i class="now" style="left:${i * dw + dw / 2 - 1}px"></i>`;
  });

  const laneBar = (d, k) => {
    const subs = d.stages[k];
    const s = STG_BY[k];
    const kind = laneKind(d, k);
    const done = subs.filter((x) => x.status.isDone).length;
    const pct = Math.round((done / subs.length) * 100);
    const dates = subs.map((x) => x.date).filter(Boolean).sort();
    const late = laneLate(d, k).length;
    const key = `${d.id}:${k}`;
    const total = EST_DAYS * dw;
    if (!dates.length) {
      return `<div class="est-lane" data-lane="${key}" style="--c:${s.c}"><span class="est-note l">sem prazo</span></div>`;
    }
    const a = dates[0];
    const z = dates[dates.length - 1];
    const range = a === z ? shortDate(a) : `${shortDate(a)} → ${shortDate(z)}`;
    const tip = `${s.n}: ${done}/${subs.length} feitas · ${range}${late ? ` · ${late} atrasada${late > 1 ? 's' : ''}` : ''}`;
    // texto ao lado da barra: quanto foi feito e o prazo (atrasada já aparece na bolinha vermelha da etapa)
    const info = kind === 'done'
      ? `${ICON.check}<span>Feito</span>`
      : `<span>${done}/${subs.length}</span><small>${range}</small>`;
    if (z < first || a > last) {
      const before = z < first;
      return `<div class="est-lane" data-lane="${key}"><span class="est-note off k-${kind} ${late ? 'late' : ''} ${before ? 'l' : 'r'}" title="${esc(tip)}">${before ? `‹ ${shortDate(z)}` : `${shortDate(a)} ›`}</span></div>`;
    }
    const x0 = Math.max(0, col(a));
    const x1 = Math.min(EST_DAYS - 1, col(z));
    const left = x0 * dw + 4;
    const w = Math.max(10, (x1 - x0 + 1) * dw - 8);
    const room = 110;
    const pos = left + w + room < total ? `left:${left + w + 8}px` : left > room ? `right:${total - left + 8}px` : '';
    return `<div class="est-lane" data-lane="${key}" style="--c:${s.c}" title="${esc(tip)}">
      <div class="est-bar k-${kind}" style="left:${left}px;width:${w}px"><i class="est-fill" style="width:${kind === 'done' ? 100 : pct}%"></i></div>
      <span class="est-info k-${kind} ${pos ? '' : 'in'}" style="${pos || `left:${left + 10}px`}">${info}</span>
    </div>`;
  };

  const laneLabel = (d, k) => {
    const subs = d.stages[k];
    const s = STG_BY[k];
    const kind = laneKind(d, k);
    const ids = laneOwners(subs);
    const hl = est.person && ids.includes(est.person);
    const late = laneLate(d, k).length;
    return `<div class="est-ll k-${kind} ${hl ? 'hl' : ''}" data-lane="${d.id}:${k}" style="--c:${s.c}" title="${esc(s.n)}: clique pra ver as subtarefas e mexer nas pessoas">
      <span class="est-dot">${kind === 'done' ? ICON.check : ''}</span><b>${esc(s.n)}</b>
      <small>${subs.filter((x) => x.status.isDone).length}/${subs.length}</small>
      ${late ? `<em class="est-lt" title="${late} ${late === 1 ? 'subtarefa atrasada' : 'subtarefas atrasadas'}">${late}</em>` : ''}
      <span class="spacer"></span>
      ${ids.length ? `<span class="stack">${ids.slice(0, 3).map((id) => avatarHTML(estPerson(id))).join('')}${ids.length > 3 ? `<span class="av more">+${ids.length - 3}</span>` : ''}</span>` : '<span class="est-nobody">ninguém</span>'}
      <span class="est-plus" aria-hidden="true">+</span>
    </div>`;
  };

  const rowHTML = (d) => {
    const lanes = STG.map((s) => s.k).filter((k) => d.stages[k].length);
    const p = estName(d.name);
    const cur = d.cur && STG_BY[d.cur];
    return `<div class="est-row ${d.wait ? 'wait' : ''}" data-d="${esc(d.id)}">
      <div class="est-left">
        <div class="est-title">
          <b title="${esc(d.name)}">${esc(p.title)}</b>
          <small title="${esc(d.name)}">${esc(p.sub)}</small>
          <div class="est-meta">${cur && !d.wait ? `<span class="est-now" style="--c:${cur.c}">${stgIcon(cur)}${esc(cur.n)}</span>` : ''}<span class="est-group" title="Grupo no Monday">${esc(d.group)}</span>${d.url ? `<button class="est-open" data-open="${esc(d.url)}" title="Abrir no Monday">${ICON.ext}</button>` : ''}</div>
        </div>
        <div class="est-lls">${lanes.map((k) => laneLabel(d, k)).join('')}</div>
      </div>
      <div class="est-track" style="width:${EST_DAYS * dw}px">${lanes.map((k) => laneBar(d, k)).join('')}</div>
    </div>`;
  };

  const section = (title, items, cls = '') =>
    items.length ? `<div class="est-sec ${cls}"><span>${esc(title)} <small>${items.length}</small></span></div>${items.map(rowHTML).join('')}` : '';
  let body = '';
  if (!est.board && boards.length > 1) for (const [id, n] of boards) body += section(boardShort(n), running.filter((d) => d.boardId === id));
  else body += running.map(rowHTML).join('');
  if (est.showWait) body += section('Aguardando', waiting, 'wait');
  if (!running.length && !(est.showWait && waiting.length))
    body += `<div class="est-empty"><b>Nada por aqui</b><span>${est.person || est.stage || state.search ? 'Tira um filtro pra ver o resto.' : 'Nenhuma demanda rodando nesses quadros.'}</span></div>`;

  const scrollTop = $('.est-scroll', root)?.scrollTop || 0;
  root.innerHTML = `${hero}${tools}
    <div class="est-card">
      <div class="est-scroll">
        <div class="est-grid" style="--dw:${dw}px;width:${LEFT_W + EST_DAYS * dw}px">
          <div class="est-ov" style="width:${EST_DAYS * dw}px">${ov}</div>
          <div class="est-head"><div class="est-left"><span>Demanda</span><span>Etapa · quem está</span></div><div class="est-days">${head}</div></div>
          ${body}
        </div>
      </div>
      ${D.errors?.length ? `<p class="est-err">Alguns quadros não carregaram: ${esc(D.errors.join(' | '))}</p>` : ''}
    </div>`;
  const sc = $('.est-scroll', root);
  if (sc) sc.scrollTop = scrollTop;
  if (est.panel) renderPanel();
}

// ---------- painel da etapa: subtarefas e pessoas ----------
function openPanel(id, k) {
  const d = est.data?.demands?.find((x) => x.id === id);
  if (!d) return;
  est.panel = { id, k, sel: new Set(d.stages[k].filter(isOpen).map((s) => s.id)), picking: false, confirm: null, q: '' };
  $('#estShade').hidden = false;
  $('#estPanel').hidden = false;
  renderPanel();
}
function closePanel() {
  est.panel = null;
  $('#estShade').hidden = true;
  $('#estPanel').hidden = true;
}
const panelDemand = () => est.data?.demands?.find((x) => x.id === est.panel?.id);

function renderPanel() {
  const P = est.panel;
  const d = panelDemand();
  if (!P || !d) return closePanel();
  const s = STG_BY[P.k];
  const subs = d.stages[P.k];
  const ids = laneOwners(subs);
  const p = estName(d.name);
  const selN = P.sel.size;
  const team = (est.data.team?.length ? est.data.team : Object.entries(est.data.people || {}).map(([id, u]) => ({ id, ...u })))
    .filter((u) => !P.q || u.name.toLowerCase().includes(P.q.toLowerCase()))
    .sort((a, b) => natural(a.name, b.name));
  const canDate = Boolean(d.dateCol);
  const subRow = (x) => {
    const late = isOpen(x) && x.date && x.date < todayIso();
    return `<li class="${x.status.isDone ? 'done' : ''}">
      <label><input type="checkbox" data-sub="${esc(x.id)}" ${P.sel.has(x.id) ? 'checked' : ''}>
        <span class="est-st" style="--c:${esc(x.status.color)}" title="${esc(x.status.label || 'Sem status')}"></span>
        <span class="est-sn">${esc(x.name)}<small>${esc(x.status.label || 'Sem status')}</small></span>
      </label>
      ${canDate ? `<label class="est-date ${late ? 'late' : ''} ${x.date ? '' : 'none'}" title="Mudar o prazo desta subtarefa">${ICON.clock}<span>${x.date ? (late ? 'venceu ' : '') + shortDate(x.date) : 'sem prazo'}</span><input type="date" data-date="${esc(x.id)}" value="${esc(x.date || '')}"></label>`
        : x.date ? `<small class="muted">${shortDate(x.date)}</small>` : ''}
      ${x.owners.length ? `<span class="stack">${x.owners.slice(0, 3).map((id) => avatarHTML(estPerson(id))).join('')}</span>` : '<span class="est-nobody">ninguém</span>'}
      ${x.url ? `<button class="est-open" data-open="${esc(x.url)}" title="Abrir no Monday">${ICON.ext}</button>` : ''}
    </li>`;
  };
  $('#estPanel').innerHTML = `
    <header style="--c:${s.c}">
      <div class="est-ph"><span class="est-now big" style="--c:${s.c}">${stgIcon(s)}${esc(s.n)}</span><span class="spacer"></span><button class="sel-x" data-p="close" title="Fechar (Esc)">×</button></div>
      <h2 title="${esc(d.name)}">${esc(p.title)}</h2>
      <p class="muted tiny">${esc(p.sub)}</p>
      <p class="muted tiny">${esc(boardShort(d.boardName))} · ${esc(d.group)}</p>
    </header>
    <div class="est-pbody">
      <h3>Quem está em ${esc(s.n)}</h3>
      <div class="est-people">
        ${ids.map((id) => `<span class="est-person">${avatarHTML(estPerson(id))}<span>${esc(estPerson(id).name)}</span><button data-p="rm" data-id="${esc(id)}" title="Tirar das subtarefas marcadas">×</button></span>`).join('') || '<span class="muted tiny">Ninguém ainda.</span>'}
        <button class="est-addp ${P.picking ? 'on' : ''}" data-p="pick">+ Colocar pessoa</button>
      </div>
      ${P.picking ? `<div class="est-picker">
        <input class="input" data-p="q" placeholder="Buscar no time" value="${esc(P.q)}" autocomplete="off">
        <div class="est-team">${team.map((u) => `<button data-p="add" data-id="${esc(u.id)}" class="${ids.includes(u.id) ? 'in' : ''}">${avatarHTML(u)}<span>${esc(u.name)}</span></button>`).join('') || '<p class="muted tiny">Ninguém com esse nome.</p>'}</div>
      </div>` : ''}
      ${canDate ? `<h3>Prazo</h3>
      <div class="est-dates">
        <input type="date" class="input" data-p="dval" value="${esc(P.dval || '')}">
        <button class="btn ghost small" data-p="dset" ${P.dval ? '' : 'disabled'}>Pôr nas marcadas</button>
        <span class="spacer"></span>
        <button class="btn ghost small" data-p="dminus" title="Adianta 1 dia útil o prazo das marcadas">−1 dia</button>
        <button class="btn ghost small" data-p="dplus" title="Atrasa 1 dia útil o prazo das marcadas">+1 dia</button>
      </div>` : ''}
      <h3 class="est-subh">Subtarefas <small>${subs.filter((x) => x.status.isDone).length}/${subs.length} feitas</small>
        <span class="spacer"></span><button class="link-btn" data-p="selopen">Marcar abertas</button><button class="link-btn" data-p="selnone">Nenhuma</button></h3>
      <p class="muted tiny">Pessoas e prazo mudam só nas subtarefas marcadas (${selN}). Pra mudar uma só, clique na data dela.</p>
      <ul class="est-subs">${subs.map(subRow).join('')}</ul>
    </div>
    ${P.confirm ? `<footer class="est-confirm">
      <span>${P.confirm.text}</span>
      <div class="spacer"></div>
      <button class="btn ghost small" data-p="cancel">Cancelar</button>
      <button class="btn primary small" data-p="go" ${P.busy ? 'disabled' : ''}>${P.busy ? 'Gravando…' : P.confirm.go}</button>
    </footer>` : ''}`;
  if (P.picking) {
    const q = $('#estPanel [data-p="q"]');
    if (q && P.focusQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); P.focusQ = false; }
  }
}

// prepara a troca e pede confirmação
function askPeople(personId, add) {
  const P = est.panel;
  const d = panelDemand();
  const subs = d.stages[P.k].filter((x) => P.sel.has(x.id));
  const target = subs.filter((x) => (add ? !x.owners.includes(personId) : x.owners.includes(personId)));
  const name = esc(estPerson(personId).name.split(' ')[0]);
  const stage = esc(STG_BY[P.k].n);
  if (!subs.length) return toast('Marque pelo menos uma subtarefa', true);
  if (!target.length) return toast(add ? `${estPerson(personId).name} já está nas marcadas` : `${estPerson(personId).name} não está nas marcadas`, true);
  P.confirm = {
    kind: 'people',
    go: add ? 'Colocar' : 'Tirar',
    add,
    personId,
    ids: target.map((x) => x.id),
    text: add
      ? `Colocar <b>${name}</b> em ${target.length} ${target.length === 1 ? 'subtarefa' : 'subtarefas'} de ${stage}?`
      : `Tirar <b>${name}</b> de ${target.length} ${target.length === 1 ? 'subtarefa' : 'subtarefas'} de ${stage}?`,
  };
  P.picking = false;
  renderPanel();
}

async function applyPeople() {
  const P = est.panel;
  const d = panelDemand();
  if (!P?.confirm || P.busy) return;
  const { add, personId, ids } = P.confirm;
  const subs = d.stages[P.k].filter((x) => ids.includes(x.id));
  const changes = subs.map((x) => ({
    boardId: d.subBoardId,
    itemId: x.id,
    columnId: d.peopleCol,
    ids: add ? [...x.owners, personId] : x.owners.filter((o) => o !== personId),
    teams: x.teams || [],
  }));
  P.busy = true;
  renderPanel();
  let r;
  try {
    r = await mon.setPeople(changes);
  } catch (e) {
    r = { ok: false, error: e.message, failed: changes.map((c) => ({ id: c.itemId })) };
  }
  const bad = new Set((r.failed || []).map((f) => String(f.id)));
  for (const c of changes) {
    if (bad.has(String(c.itemId))) continue;
    const x = subs.find((s) => s.id === c.itemId);
    if (x) x.owners = c.ids;
  }
  if (add && !est.data.people[personId]) {
    const u = est.data.team?.find((t) => t.id === personId);
    if (u) est.data.people[personId] = { name: u.name, photo: u.photo };
  }
  P.busy = false;
  P.confirm = null;
  const name = estPerson(personId).name.split(' ')[0];
  const okN = changes.length - bad.size;
  if (bad.size) toast(`${okN} gravadas, ${bad.size} não. ${r.error || r.failed?.[0]?.error || ''}`, true);
  else toast(add ? `${name} entrou em ${okN} ${okN === 1 ? 'subtarefa' : 'subtarefas'}` : `${name} saiu de ${okN} ${okN === 1 ? 'subtarefa' : 'subtarefas'}`);
  renderEsteira();
}

// soma dias úteis (pula sábado e domingo)
function bizAdd(isoDate, n) {
  let d = parse(isoDate);
  const step = n < 0 ? -1 : 1;
  for (let k = Math.abs(n); k > 0; ) { d = addDays(d, step); if (d.getDay() % 6) k--; }
  return iso(d);
}

// muda o prazo das marcadas (pede confirmação antes)
function askDates(pick, what, onlyDated = false) {
  const P = est.panel;
  const d = panelDemand();
  const subs = d.stages[P.k].filter((x) => P.sel.has(x.id) && (!onlyDated || x.date));
  if (!subs.length) return toast(onlyDated ? 'Nenhuma marcada tem prazo pra mudar' : 'Marque pelo menos uma subtarefa', true);
  const list = subs.map((x) => ({ id: x.id, date: pick(x) })).filter((c) => c.date && c.date !== subs.find((x) => x.id === c.id).date);
  if (!list.length) return toast('Já está com esse prazo', true);
  P.confirm = { kind: 'date', go: 'Mudar prazo', list, text: `Mudar o prazo de ${list.length} ${list.length === 1 ? 'subtarefa' : 'subtarefas'} ${what}?` };
  P.picking = false;
  renderPanel();
}

async function writeDates(list) {
  const d = panelDemand();
  const changes = list.map((c) => ({ boardId: d.subBoardId, itemId: c.id, columnId: d.dateCol, date: c.date || '' }));
  let r;
  try {
    r = await mon.setDates(changes);
  } catch (e) {
    r = { ok: false, error: e.message, failed: changes.map((c) => ({ id: c.itemId })) };
  }
  const bad = new Set((r.failed || []).map((f) => String(f.id)));
  const all = Object.values(d.stages).flat();
  for (const c of list) if (!bad.has(String(c.id))) { const x = all.find((s) => s.id === c.id); if (x) x.date = c.date || null; }
  d.cur = curStage(d);
  return { ok: list.length - bad.size, bad: bad.size, error: r.error || r.failed?.[0]?.error || '' };
}

async function applyDates() {
  const P = est.panel;
  if (!P?.confirm || P.busy) return;
  P.busy = true;
  renderPanel();
  const r = await writeDates(P.confirm.list);
  P.busy = false;
  P.confirm = null;
  if (r.bad) toast(`${r.ok} gravadas, ${r.bad} não. ${r.error}`, true);
  else toast(`Prazo mudado em ${r.ok} ${r.ok === 1 ? 'subtarefa' : 'subtarefas'}`);
  renderEsteira();
}

// uma subtarefa só: grava direto (é o mesmo que mudar a data no Monday)
async function saveOneDate(id, date) {
  const r = await writeDates([{ id, date }]);
  if (r.bad) toast(`Não deu pra mudar o prazo. ${r.error}`, true);
  else toast(date ? `Prazo: ${shortDate(date)}` : 'Prazo tirado');
  renderEsteira();
}

function openPersonPop(anchor) {
  const ids = [...new Set((est.data.demands || []).flatMap((d) => Object.values(d.stages).flat().filter(isOpen).flatMap((s) => s.owners)))];
  const list = ids.map((id) => ({ id, ...estPerson(id) })).sort((a, b) => natural(a.name, b.name));
  const pop = $('#pop');
  pop.innerHTML = list.length
    ? list.map((u) => `<button data-id="${esc(u.id)}">${avatarHTML(u)}<span>${esc(u.name)}</span></button>`).join('')
    : '<p class="pop-note">Ninguém marcado nas subtarefas abertas.</p>';
  placePop(pop, anchor, 'list est-ppop');
  pop.onclick = (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    pop.hidden = true;
    est.person = b.dataset.id;
    renderEsteira();
  };
}

// ---------- Configurações › Gestão ----------
let gBoards = [];
let gSel = new Set();
async function drawGestaoSettings() {
  const on = gestaoOn();
  $('#prefGestao').checked = on;
  $('#gestaoBoardsWrap').hidden = !on;
  if (!on) return;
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
    const open = t.closest('[data-open]');
    if (open) return mon.openUrl(open.dataset.open);
    const st = t.closest('[data-est-stage]');
    if (st) { est.stage = est.stage === st.dataset.estStage ? '' : st.dataset.estStage; return renderEsteira(); }
    const bd = t.closest('[data-est-board]');
    if (bd) { est.board = bd.dataset.estBoard; localStorage.setItem('est.board', est.board); return renderEsteira(); }
    const lane = t.closest('[data-lane]');
    if (lane) { const [id, k] = lane.dataset.lane.split(':'); return openPanel(id, k); }
    const a = t.closest('[data-est]')?.dataset.est;
    if (a === 'prev') est.offset--;
    else if (a === 'next') est.offset++;
    else if (a === 'today') est.offset = 0;
    else if (a === 'nostage') est.stage = '';
    else if (a === 'noperson') est.person = '';
    else if (a === 'reload') { est.data = null; return loadEsteira(); }
    else if (a === 'person') { e.stopPropagation(); return openPersonPop(t.closest('[data-est]')); }
    else return;
    renderEsteira();
  });
  $('#esteira').addEventListener('change', (e) => {
    if (e.target.dataset.est !== 'wait') return;
    est.showWait = e.target.checked;
    localStorage.setItem('est.wait', est.showWait ? '1' : '0');
    renderEsteira();
  });

  $('#estShade').onclick = closePanel;
  $('#estPanel').addEventListener('click', (e) => {
    const dc = e.target.closest('.est-date');
    if (dc) { e.preventDefault(); try { $('input', dc).showPicker(); } catch { $('input', dc).focus(); } return; }
    const b = e.target.closest('[data-p], [data-open]');
    if (!b) return;
    if (b.dataset.open) return mon.openUrl(b.dataset.open);
    const P = est.panel;
    const d = panelDemand();
    const a = b.dataset.p;
    if (a === 'close') return closePanel();
    if (a === 'pick') { P.picking = !P.picking; P.focusQ = P.picking; P.confirm = null; }
    if (a === 'add') return askPeople(b.dataset.id, true);
    if (a === 'rm') return askPeople(b.dataset.id, false);
    if (a === 'cancel') P.confirm = null;
    if (a === 'go') return P.confirm?.kind === 'date' ? applyDates() : applyPeople();
    if (a === 'dset') return askDates((x) => P.dval, `pra ${shortDate(P.dval)}`);
    if (a === 'dminus') return askDates((x) => x.date && bizAdd(x.date, -1), 'em 1 dia útil pra trás', true);
    if (a === 'dplus') return askDates((x) => x.date && bizAdd(x.date, 1), 'em 1 dia útil pra frente', true);
    if (a === 'selopen') P.sel = new Set(d.stages[P.k].filter(isOpen).map((s) => s.id));
    if (a === 'selnone') P.sel = new Set();
    if (a === 'q') return;
    renderPanel();
  });
  $('#estPanel').addEventListener('change', (e) => {
    if (e.target.dataset.p === 'dval') { est.panel.dval = e.target.value; est.panel.confirm = null; return renderPanel(); }
    if (e.target.dataset.date) return saveOneDate(e.target.dataset.date, e.target.value);
    const id = e.target.dataset.sub;
    if (!id || !est.panel) return;
    e.target.checked ? est.panel.sel.add(id) : est.panel.sel.delete(id);
    est.panel.confirm = null;
    renderPanel();
  });
  $('#estPanel').addEventListener('input', (e) => {
    if (e.target.dataset.p !== 'q') return;
    est.panel.q = e.target.value;
    est.panel.focusQ = true;
    renderPanel();
  });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (isEsteira()) renderEsteira(); }, 120); });
  applyView();
  if (isEsteira()) loadEsteira();
}
