// Conversa com a API do Monday (GraphQL). Roda só no processo principal: o token nunca vai pra tela.
const API_URL = 'https://api.monday.com/v2';

class MondayError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gql(token, query, variables = {}, tries = 3) {
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ query, variables }),
    });
  } catch (e) {
    throw new MondayError('Sem conexão com o Monday', 'NETWORK');
  }
  if (res.status === 401 || res.status === 403) throw new MondayError('Token inválido ou sem permissão', 'AUTH');

  let json;
  try {
    json = await res.json();
  } catch {
    throw new MondayError(`O Monday respondeu ${res.status}`, 'HTTP');
  }

  const errs = json.errors || (json.error_message ? [{ message: json.error_message, extensions: { code: json.error_code } }] : null);
  if (errs && errs.length) {
    const msg = errs.map((e) => e.message).join('; ');
    const ext = errs[0].extensions || {};
    const code = ext.code || json.error_code || '';
    if (tries > 0 && /complexity|rate.?limit|too many/i.test(msg + code)) {
      const wait = Number(ext.retry_in_seconds || json.retry_in_seconds || 10);
      await sleep(Math.min(wait, 60) * 1000);
      return gql(token, query, variables, tries - 1);
    }
    if (/not authenticated|unauthorized/i.test(msg)) throw new MondayError('Token inválido ou sem permissão', 'AUTH');
    throw new MondayError(msg, code);
  }
  return json.data;
}

const safeJSON = (s) => {
  if (!s) return {};
  if (typeof s === 'object') return s;
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
};

// Os nomes do campo de foto mudam entre versões da API: tenta alguns e, se nenhum existir, segue sem foto.
async function getMe(token) {
  for (const photo of ['photo_url { thumb_small }', 'photo_thumb_small', '']) {
    try {
      const d = await gql(token, `query { me { id name ${photo} account { slug name } } }`);
      return { ...d.me, photo_thumb_small: d.me.photo_url?.thumb_small || d.me.photo_thumb_small || null };
    } catch (e) {
      if (!photo || !/cannot query field|must have a selection/i.test(e.message)) throw e;
    }
  }
}

// Nome e foto de várias pessoas (100 por vez).
async function getUsers(token, ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    let d;
    try {
      d = await gql(token, `query($ids:[ID!]) { users(ids:$ids, limit:100) { id name photo_url { thumb_small } } }`, { ids: part });
    } catch (e) {
      if (!/cannot query field|must have a selection/i.test(e.message)) throw e;
      d = await gql(token, `query($ids:[ID!]) { users(ids:$ids, limit:100) { id name } }`, { ids: part });
    }
    for (const u of d.users || []) out[String(u.id)] = { name: u.name, photo: u.photo_url?.thumb_small || null };
    // conta desativada (quem saiu) não vem na busca normal: pega pelo menos o nome
    const gone = part.filter((id) => !out[String(id)]);
    if (gone.length) {
      try {
        const g = await gql(token, `query($ids:[ID!]) { users(ids:$ids, limit:100, non_active:true) { id name } }`, { ids: gone });
        for (const u of g.users || []) out[String(u.id)] = { name: u.name, photo: null, off: true };
      } catch (e) {
        if (e.code === 'AUTH') throw e;
      }
    }
  }
  return out;
}

// Quadros que a pessoa usa, do mais usado pro menos.
async function listBoards(token) {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const d = await gql(
      token,
      `query($page:Int!){ boards(limit:100, page:$page, state:active, order_by:used_at){ id name type workspace { name } } }`,
      { page }
    );
    all.push(...d.boards);
    if (d.boards.length < 100) break;
  }
  return all
    .filter((b) => !b.type || b.type === 'board')
    .map((b) => ({ id: b.id, name: b.name, workspace: b.workspace?.name || '' }));
}

const colsQuery = (field) =>
  `query($ids:[ID!]){ boards(ids:$ids, limit:100, state:all){ id name columns { id title type ${field} } } }`;

async function boardsWithColumns(token, ids) {
  if (!ids.length) return [];
  // a API devolve no máximo 100 quadros por vez
  if (ids.length > 50) {
    const out = [];
    for (let i = 0; i < ids.length; i += 50) out.push(...(await boardsWithColumns(token, ids.slice(i, i + 50))));
    return out;
  }
  let d;
  let field = 'settings_str';
  try {
    d = await gql(token, colsQuery(field), { ids });
  } catch (e) {
    if (!/settings_str/i.test(e.message)) throw e;
    field = 'settings';
    d = await gql(token, colsQuery(field), { ids });
  }
  return d.boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) => ({ id: c.id, title: c.title, type: c.type, settings: safeJSON(c[field]) })),
  }));
}

function pickColumn(cols, types, prefer) {
  const ok = cols.filter((c) => types.includes(c.type));
  return (prefer && ok.find((c) => prefer.test(c.title))) || ok[0] || null;
}

const DONE_WORDS = /feito|conclu|finaliz|entregue|aprovad|done|complete/i;

// Opções do status (nome, cor, ordem) a partir das configurações da coluna.
function statusOptions(col) {
  const s = col?.settings || {};
  const hasDone = Array.isArray(s.done_colors);
  const done = new Set((s.done_colors || []).map(Number));
  const off = new Set((s.deactivated_labels || []).map(Number));
  let out = [];
  if (Array.isArray(s.labels)) {
    out = s.labels.map((l) => ({
      index: Number(l.id ?? l.index),
      label: l.label ?? l.name,
      color: l.color_hex || l.hex || l.color,
      off: l.is_deactivated,
    }));
  } else if (s.labels && typeof s.labels === 'object') {
    out = Object.entries(s.labels).map(([i, label]) => ({
      index: Number(i),
      label,
      color: s.labels_colors?.[i]?.color,
    }));
  }
  const pos = s.labels_positions_v2 || {};
  return out
    .filter((o) => o.label && !o.off && !off.has(o.index))
    .map((o) => ({
      index: o.index,
      label: o.label,
      color: o.color || '#797e93',
      isDone: hasDone ? done.has(o.index) : DONE_WORDS.test(o.label),
    }))
    .sort((a, b) => (pos[a.index] ?? a.index) - (pos[b.index] ?? b.index));
}

const folderColumn = (cols) => cols.find((c) => c.type === 'link' && /pasta da oferta/i.test(c.title))?.id || null;
const reviewerColumn = (cols, ownerCol) =>
  cols.find((c) => ['people', 'multiple-person'].includes(c.type) && c.id !== ownerCol && /revis/i.test(c.title))?.id || null;
const mockupColumn = (cols) => cols.find((c) => c.type === 'link' && /mock.?up/i.test(c.title))?.id || null;

// Para cada quadro escolhido, descobre onde ficam as subtarefas e quais colunas usar.
async function buildSources(token, boardIds) {
  const boards = await boardsWithColumns(token, boardIds);
  const subToParent = {};
  const sources = [];

  for (const b of boards) {
    const sub = b.columns.find((c) => c.type === 'subtasks');
    const subId = sub?.settings?.boardIds?.[0];
    if (subId) subToParent[String(subId)] = b;
    const people = pickColumn(b.columns, ['people', 'multiple-person'], /respons/i);
    if (people) {
      const status = pickColumn(b.columns, ['status', 'color'], /^status$/i);
      sources.push({
        kind: 'item',
        boardId: String(b.id),
        parentBoardId: String(b.id),
        boardName: b.name,
        peopleCol: people.id,
        dateCol: pickColumn(b.columns, ['date'], /prazo/i)?.id || null,
        statusCol: status?.id || null,
        options: statusOptions(status),
        folderCol: folderColumn(b.columns),
        mockupCol: mockupColumn(b.columns),
        reviewerCol: reviewerColumn(b.columns, people.id),
        timeCol: null,
        linkCol: null,
        docsCol: null,
      });
    }
  }

  const subBoards = await boardsWithColumns(token, Object.keys(subToParent));
  const subLink = (sb) => (sb.columns.find((c) => c.type === 'link' && /^link$/i.test(c.title.trim())) || null)?.id || null;
  // tarefas principais: os Docs ficam no "Link" das subtarefas delas
  for (const sb of subBoards) {
    const parent = subToParent[String(sb.id)];
    const src = sources.find((x) => x.kind === 'item' && x.boardId === String(parent.id));
    if (src) src.docsCol = subLink(sb);
  }
  for (const sb of subBoards) {
    const parent = subToParent[String(sb.id)];
    const people = pickColumn(sb.columns, ['people', 'multiple-person'], /respons/i);
    if (!people) continue;
    const status = pickColumn(sb.columns, ['status', 'color'], /^status$/i);
    sources.push({
      kind: 'sub',
      boardId: String(sb.id),
      parentBoardId: String(parent.id),
      boardName: parent.name,
      peopleCol: people.id,
      dateCol: pickColumn(sb.columns, ['date'], /prazo/i)?.id || null,
      statusCol: status?.id || null,
      options: statusOptions(status),
      folderCol: folderColumn(parent.columns), // fica na tarefa principal
      mockupCol: mockupColumn(parent.columns), // idem
      reviewerCol: reviewerColumn(sb.columns, people.id),
      timeCol: pickColumn(sb.columns, ['numbers', 'numeric'], /tempo do bloco/i)?.id || null,
      linkCol: subLink(sb),
      docsCol: subLink(sb),
    });
  }
  return sources;
}

const ITEM_FIELDS = `id name group { title color } parent_item { id name group { title color } }
  column_values(ids:$cols) { id text value
    ... on StatusValue { label index is_done updated_at }
    ... on DateValue { date }
    ... on PeopleValue { persons_and_teams { id kind } } }`;

function personIds(cv) {
  if (!cv) return [];
  const list = cv.persons_and_teams || safeJSON(cv.value).personsAndTeams || [];
  return list.filter((p) => p.kind !== 'team').map((p) => String(p.id));
}

function isMine(cv, meId) {
  if (!cv) return false;
  let list = cv.persons_and_teams;
  if (!list) list = safeJSON(cv.value).personsAndTeams || [];
  return list.some((p) => p.kind !== 'team' && String(p.id) === String(meId));
}

function toTask(it, src, slug) {
  const cv = Object.fromEntries((it.column_values || []).map((c) => [c.id, c]));
  const st = cv[src.statusCol];
  const dt = cv[src.dateCol];
  const opt = src.options.find((o) => o.index === Number(st?.index));
  const date = dt?.date || safeJSON(dt?.value).date || null;
  const secs = src.timeCol ? Number(cv[src.timeCol]?.text || safeJSON(cv[src.timeCol]?.value)) : NaN;
  const link = src.linkCol ? safeJSON(cv[src.linkCol]?.value).url || null : null;
  const ownFolder = src.kind === 'item' && src.folderCol ? safeJSON(cv[src.folderCol]?.value).url || null : null;
  const ownMockup = src.kind === 'item' && src.mockupCol ? safeJSON(cv[src.mockupCol]?.value).url || null : null;
  const ids = (col) => personIds(cv[col]);
  return {
    id: String(it.id),
    name: it.name,
    owners: ids(src.peopleCol),
    reviewers: src.reviewerCol ? ids(src.reviewerCol) : [],
    kind: src.kind,
    boardId: src.boardId,
    parentBoardId: src.parentBoardId,
    boardName: src.boardName,
    statusCol: src.statusCol,
    timeCol: src.timeCol,
    linkCol: src.linkCol,
    seconds: Number.isFinite(secs) && secs > 0 ? secs : null,
    link,
    folder: ownFolder, // nas subtarefas é preenchido depois, com a pasta da tarefa principal
    mockup: ownMockup,
    group: it.group?.title || '',
    parent:
      src.kind === 'sub' && it.parent_item
        ? { id: String(it.parent_item.id), name: it.parent_item.name, group: it.parent_item.group?.title || '' }
        : null,
    date,
    status: {
      label: st?.label ?? st?.text ?? '',
      index: st?.index ?? null,
      color: opt?.color || '#797e93',
      isDone: Boolean(st?.is_done || opt?.isDone),
      at: st?.updated_at || null, // quando o status mudou por último (no feito = quando foi finalizada)
    },
    url: slug ? `https://${slug}.monday.com/boards/${src.boardId}/pulses/${it.id}` : null,
  };
}

// Itens (ou subitens) de um quadro em que a pessoa é responsável.
async function fetchMine(token, src, meId, slug) {
  const cols = [src.peopleCol, src.dateCol, src.statusCol, src.timeCol, src.linkCol, src.kind === 'item' && src.folderCol, src.kind === 'item' && src.mockupCol, src.reviewerCol].filter(Boolean);
  const rules = [{ column_id: src.peopleCol, compare_value: [`person-${meId}`], operator: 'any_of' }];
  let first;
  try {
    first = await gql(
      token,
      `query($b:[ID!], $cols:[String!], $rules:[ItemsQueryRule!]) {
        boards(ids:$b) { items_page(limit:200, query_params:{ rules:$rules }) { cursor items { ${ITEM_FIELDS} } } } }`,
      { b: [src.boardId], cols, rules }
    );
  } catch (e) {
    if (e.code === 'AUTH' || e.code === 'NETWORK') throw e;
    // Se o filtro não for aceito, busca tudo e filtra aqui.
    first = await gql(
      token,
      `query($b:[ID!], $cols:[String!]) { boards(ids:$b) { items_page(limit:200) { cursor items { ${ITEM_FIELDS} } } } }`,
      { b: [src.boardId], cols }
    );
  }
  const page = first.boards?.[0]?.items_page;
  const items = [...(page?.items || [])];
  let cursor = page?.cursor;
  for (let n = 0; cursor && n < 40; n++) {
    const d = await gql(
      token,
      `query($c:String!, $cols:[String!]) { next_items_page(limit:200, cursor:$c) { cursor items { ${ITEM_FIELDS} } } }`,
      { c: cursor, cols }
    );
    items.push(...d.next_items_page.items);
    cursor = d.next_items_page.cursor;
  }
  const tasks = items
    // subtarefa sem tarefa-mãe = a mãe foi apagada; é lixo, não mostra
    .filter((it) => src.kind !== 'sub' || it.parent_item)
    .filter((it) => isMine(it.column_values.find((c) => c.id === src.peopleCol), meId))
    .map((it) => toTask(it, src, slug));
  await addDemandLinks(token, tasks, src);
  return tasks;
}

// Histórico: tudo que a pessoa já finalizou, em TODOS os quadros (os inativos e arquivados também, porque
// quando um quadro enche o time cria outro). Busca só o necessário: status, data e tempo.
async function fetchAllDone(token, meId) {
  const ids = [];
  for (const state of ['active', 'archived']) {
    for (let page = 1; page <= 5; page++) {
      const d = await gql(token, `query($p:Int!){ boards(limit:100, page:$p, state:${state}){ id type } }`, { p: page });
      ids.push(...d.boards.filter((b) => !b.type || b.type === 'board').map((b) => String(b.id)));
      if (d.boards.length < 100) break;
    }
  }
  const queue = await buildSources(token, ids);
  const tasks = [];
  const errors = [];
  const F = `cursor items { id name parent_item { id name } column_values(ids:$cols) { id text value ... on StatusValue { index label is_done updated_at } ... on PeopleValue { persons_and_teams { id kind } } } }`;
  const worker = async () => {
    while (queue.length) {
      const src = queue.shift();
      if (!src.statusCol) continue;
      const cols = [src.peopleCol, src.statusCol, src.timeCol].filter(Boolean);
      const rules = [{ column_id: src.peopleCol, compare_value: [`person-${meId}`], operator: 'any_of' }];
      try {
        let d = await gql(token, `query($b:[ID!], $cols:[String!], $rules:[ItemsQueryRule!]) { boards(ids:$b, state:all) { items_page(limit:500, query_params:{ rules:$rules }) { ${F} } } }`, { b: [src.boardId], cols, rules });
        let page = d.boards?.[0]?.items_page;
        for (let n = 0; page && n < 40; n++) {
          for (const it of page.items) if (src.kind !== 'sub' || it.parent_item) {
            if (isMine(it.column_values.find((c) => c.id === src.peopleCol), meId)) tasks.push(toTask(it, src, null));
          }
          if (!page.cursor) break;
          d = await gql(token, `query($c:String!, $cols:[String!]) { next_items_page(limit:500, cursor:$c) { ${F} } }`, { c: page.cursor, cols });
          page = d.next_items_page;
        }
      } catch (e) {
        if (e.code === 'AUTH') throw e;
        errors.push(`${src.boardName}: ${e.message}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { tasks, errors };
}

// Na demanda (tarefa principal): "Pasta da Oferta", "Mockup" e os Google Docs que estão no "Link" das subtarefas.
const isDoc = (u) => /^https:\/\/docs\.google\.com\//i.test(String(u || ''));
// a copy é a subtarefa com "Copy" no nome (ou a escrita do funil); revisão, call e tradução não contam
function pickCopy(docs) {
  const score = (n) => (/revis|\bcall\b|tradu/i.test(n) ? 0 : /\bcopy\b/i.test(n) ? 2 : /escrita (do )?funil|funil vsl/i.test(n) ? 1 : 0);
  return docs.map((d) => [score(d.name), d]).filter((x) => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1].url || null;
}
async function addDemandLinks(token, tasks, src) {
  const demandOf = (t) => (src.kind === 'sub' ? t.parent?.id : t.id);
  const ids = [...new Set(tasks.map(demandOf).filter(Boolean))];
  const cols = src.kind === 'sub' ? [src.folderCol, src.mockupCol].filter(Boolean) : [];
  if (!ids.length || (!cols.length && !src.docsCol)) return;
  const map = {};
  for (let i = 0; i < ids.length; i += 50) {
    const d = await gql(
      token,
      `query($ids:[ID!], $cols:[String!]${src.docsCol ? ', $dc:[String!]' : ''}) { items(ids:$ids, limit:50) { id column_values(ids:$cols) { id value }
        ${src.docsCol ? 'subitems { id name column_values(ids:$dc) { value } }' : ''} } }`,
      src.docsCol ? { ids: ids.slice(i, i + 50), cols, dc: [src.docsCol] } : { ids: ids.slice(i, i + 50), cols }
    );
    for (const it of d.items) {
      const url = (col) => (col ? safeJSON(it.column_values.find((c) => c.id === col)?.value).url || null : null);
      const docs = (it.subitems || [])
        .map((s) => ({ name: s.name, url: safeJSON(s.column_values[0]?.value).url || null }))
        .filter((x) => isDoc(x.url));
      map[it.id] = { folder: url(src.folderCol), mockup: url(src.mockupCol), docs, copy: pickCopy(docs) };
    }
  }
  for (const t of tasks) {
    const m = map[demandOf(t)];
    if (!m) continue;
    if (src.kind === 'sub') {
      t.folder = m.folder;
      t.mockup = m.mockup;
    }
    t.docs = m.docs;
    t.copy = m.copy;
  }
}

async function setStatus(token, boardId, itemId, columnId, index) {
  await gql(
    token,
    `mutation($b:ID!, $i:ID!, $c:String!, $v:JSON!) { change_column_value(board_id:$b, item_id:$i, column_id:$c, value:$v) { id } }`,
    { b: String(boardId), i: String(itemId), c: columnId, v: JSON.stringify({ index: Number(index) }) }
  );
}

async function updateColumns(token, boardId, itemId, values) {
  await gql(
    token,
    `mutation($b:ID!, $i:ID!, $v:JSON!) { change_multiple_column_values(board_id:$b, item_id:$i, column_values:$v) { id } }`,
    { b: String(boardId), i: String(itemId), v: JSON.stringify(values) }
  );
}

// ---------- menções (@) nos comentários ----------
// O Monday não tem "minhas notificações" na API; então olha os comentários mais novos da conta
// e pega os que têm uma menção com o meu id (data-mention-id="123").
async function getMentions(token, meId, sinceMs) {
  const d = await gql(
    token,
    `query { updates(limit: 40) { id created_at text_body body creator { id name } item { id name board { id } }
      replies { id created_at text_body body creator { id name } } } }`
  );
  const tag = `data-mention-id="${meId}"`;
  const out = [];
  for (const u of d.updates || []) {
    for (const x of [u, ...(u.replies || [])]) {
      const at = Date.parse(x.created_at);
      if (!(at > sinceMs) || !String(x.body || '').includes(tag) || String(x.creator?.id) === String(meId)) continue;
      out.push({
        id: String(x.id),
        updateId: String(u.id),
        at,
        who: x.creator?.name || 'Alguém',
        text: String(x.text_body || '').replace(/\s+/g, ' ').trim().slice(0, 160),
        itemId: u.item?.id ? String(u.item.id) : null,
        itemName: u.item?.name || '',
        boardId: u.item?.board?.id ? String(u.item.board.id) : null,
      });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

// ---------- sugestões: viram subelemento da tarefa "APP DAILY (NÃO APAGAR)" ----------
const SUGGEST_ITEM = '13734244198';
const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function sendSuggestion(token, text, who, version) {
  // confere que é mesmo a tarefa certa antes de escrever qualquer coisa
  const d = await gql(token, `query($i:[ID!]){ items(ids:$i){ id name state } }`, { i: [SUGGEST_ITEM] });
  const it = d.items?.[0];
  if (!it || it.state === 'deleted' || !/app daily/i.test(it.name)) throw new MondayError('Não achei a tarefa de sugestões no Monday');
  const flat = text.replace(/\s+/g, ' ').trim();
  const name = flat.length > 200 ? flat.slice(0, 197) + '…' : flat;
  const body = `${escHtml(text).replace(/\n/g, '<br>')}<br><br>— ${escHtml(who)}, pelo Daily v${escHtml(version)}`;
  let target;
  try {
    const r = await gql(token, `mutation($p:ID!, $n:String!){ create_subitem(parent_item_id:$p, item_name:$n){ id } }`, { p: SUGGEST_ITEM, n: name }, 0);
    target = r.create_subitem.id;
  } catch (e) {
    if (e.code === 'AUTH' || e.code === 'NETWORK') throw e;
    target = null; // sem permissão pra criar subelemento: vira comentário na própria tarefa
  }
  try {
    await gql(token, `mutation($i:ID!, $b:String!){ create_update(item_id:$i, body:$b){ id } }`, { i: target || SUGGEST_ITEM, b: body }, 0);
  } catch (e) {
    if (!target) throw e;
  }
  return { as: target ? 'subitem' : 'update' };
}

// Tarefas que sumiram da sua lista: você ainda é o responsável? (null = apagada/arquivada, não avisa)
async function stillMine(token, list, meId) {
  const out = {};
  for (let i = 0; i < list.length; i += 50) {
    const part = list.slice(i, i + 50);
    const d = await gql(
      token,
      `query($i:[ID!]){ items(ids:$i){ id state column_values(types:[people]){ id ... on PeopleValue { persons_and_teams { id kind } } } } }`,
      { i: part.map((x) => x.id) }
    );
    const got = new Map((d.items || []).map((it) => [String(it.id), it]));
    for (const x of part) {
      const it = got.get(String(x.id));
      if (!it || it.state !== 'active') { out[x.id] = null; continue; }
      const col = it.column_values.find((c) => c.id === x.peopleCol);
      out[x.id] = col ? isMine(col, meId) : null;
    }
  }
  return out;
}

// ---------- Gestão: a esteira de produção do time ----------
// Cada demanda (tarefa principal) tem subtarefas com uma coluna "Área" (COPY, AV, DEV...).
// A esteira junta essas subtarefas em 4 etapas: Copy, IA, Edição e Devs.
// fora da esteira: modelos, finalizadas, pausadas e o que já foi pro produto/tráfego/afiliado
const SKIP_GROUP = /template|finaliz|descart|demandas padr|veicul|veincula|vincula|afiliad|oxigena|black friday|pausad|^\s*produto\s*$/i;
const WAIT_GROUP = /a iniciar|stand ?by|backlog/i;

function stageOf(area, name) {
  const a = String(area || '').trim().toLowerCase();
  const n = String(name || '');
  if (/^copy/.test(a)) return 'cp';
  if (/^dev/.test(a)) return 'dv';
  if (/^av/.test(a)) return /gerar ia|\bia\b|ia creator/i.test(n) ? 'ia' : 'ed';
  if (a) return null; // design, tradução, produto, hub...: fora da esteira
  if (/gerar ia|\(ia\)/i.test(n)) return 'ia';
  if (/^editar|edição|editor/i.test(n)) return 'ed';
  if (/página|embed|vturb|backend/i.test(n)) return 'dv';
  if (/copy|escrita|brief/i.test(n)) return 'cp';
  return null;
}

const SUB_FIELDS = `id name column_values(ids:$cols) { id text value
  ... on StatusValue { label index is_done }
  ... on DateValue { date }
  ... on PeopleValue { persons_and_teams { id kind } } }`;

async function fetchEsteira(token, boardIds, slug) {
  const boards = await boardsWithColumns(token, boardIds);
  const subOf = {};
  for (const b of boards) {
    const id = b.columns.find((c) => c.type === 'subtasks')?.settings?.boardIds?.[0];
    if (id) subOf[b.id] = String(id);
  }
  const subBoards = await boardsWithColumns(token, [...new Set(Object.values(subOf))]);
  const demands = [];
  const errors = [];
  await Promise.all(boards.map(async (b) => {
    const sb = subBoards.find((x) => String(x.id) === subOf[b.id]);
    if (!sb) return;
    const isStatus = (c) => ['status', 'color'].includes(c.type);
    const col = {
      people: pickColumn(sb.columns, ['people', 'multiple-person'], /respons/i)?.id,
      area: sb.columns.find((c) => isStatus(c) && /^[áa]rea$/i.test(c.title.trim()))?.id || null,
      status: sb.columns.find((c) => isStatus(c) && /^status$/i.test(c.title.trim()))?.id,
      date: pickColumn(sb.columns, ['date'], /prazo/i)?.id || null,
    };
    if (!col.people || !col.status) return;
    const opts = statusOptions(sb.columns.find((c) => c.id === col.status));
    try {
      // 1) as demandas do quadro, só dos grupos que estão rodando (o "Finalizadas" é enorme e fica de fora)
      const g0 = await gql(token, `query($b:[ID!]) { boards(ids:$b) { groups { id title } } }`, { b: [b.id] });
      const groups = (g0.boards?.[0]?.groups || []).filter((g) => !SKIP_GROUP.test(g.title));
      const keep = [];
      for (const g of groups) {
        let d = await gql(token, `query($b:[ID!], $g:[String]) { boards(ids:$b) { groups(ids:$g) { items_page(limit:200) { cursor items { id name } } } } }`, { b: [b.id], g: [g.id] });
        let page = d.boards?.[0]?.groups?.[0]?.items_page;
        keep.push(...(page?.items || []).map((it) => ({ ...it, group: g.title })));
        for (let n = 0; page?.cursor && n < 5; n++) {
          d = await gql(token, `query($c:String!) { next_items_page(limit:200, cursor:$c) { cursor items { id name } } }`, { c: page.cursor });
          page = d.next_items_page;
          keep.push(...(page?.items || []).map((it) => ({ ...it, group: g.title })));
        }
      }
      // 2) as subtarefas só das que ainda estão rodando
      const cols = [col.people, col.area, col.status, col.date].filter(Boolean);
      const parts = [];
      for (let i = 0; i < keep.length; i += 25) parts.push(keep.slice(i, i + 25));
      const fetchPart = (part) =>
        gql(token, `query($ids:[ID!], $cols:[String!]) { items(ids:$ids, limit:25) { id subitems { ${SUB_FIELDS} } } }`, { ids: part.map((x) => x.id), cols }).then((r) => ({ part, r }));
      const got = [];
      for (let i = 0; i < parts.length; i += 3) got.push(...(await Promise.all(parts.slice(i, i + 3).map(fetchPart))));
      for (const { part, r } of got) {
        for (const it of r.items || []) {
          const base = part.find((x) => String(x.id) === String(it.id));
          const stages = { cp: [], ia: [], ed: [], dv: [] };
          for (const s of it.subitems || []) {
            const cv = Object.fromEntries((s.column_values || []).map((c) => [c.id, c]));
            const st = stageOf(cv[col.area]?.label ?? cv[col.area]?.text, s.name);
            if (!st) continue;
            const sv = cv[col.status];
            const opt = opts.find((o) => o.index === Number(sv?.index));
            const raw = cv[col.people]?.persons_and_teams || safeJSON(cv[col.people]?.value).personsAndTeams || [];
            stages[st].push({
              id: String(s.id),
              name: s.name,
              owners: raw.filter((p) => p.kind !== 'team').map((p) => String(p.id)),
              status: { label: sv?.label ?? sv?.text ?? '', color: opt?.color || '#797e93', isDone: Boolean(sv?.is_done || opt?.isDone) },
              date: cv[col.date]?.date || safeJSON(cv[col.date]?.value).date || null,
              url: slug ? `https://${slug}.monday.com/boards/${sb.id}/pulses/${s.id}` : null,
            });
          }
          const open = Object.values(stages).flat().filter((s) => !s.status.isDone).length;
          if (!open) continue; // nada pra fazer na esteira
          const group = base?.group || '';
          demands.push({
            id: String(it.id),
            name: base?.name || '',
            boardId: String(b.id),
            boardName: b.name,
            group,
            wait: WAIT_GROUP.test(group),
            url: slug ? `https://${slug}.monday.com/boards/${b.id}/pulses/${it.id}` : null,
            subBoardId: String(sb.id),
            stages,
          });
        }
      }
    } catch (e) {
      if (e.code === 'AUTH') throw e;
      errors.push(`${b.name}: ${e.message}`);
    }
  }));
  return { demands, errors };
}

module.exports = { MondayError, gql, getMe, getUsers, listBoards, buildSources, fetchMine, fetchAllDone, setStatus, updateColumns, getMentions, sendSuggestion, stillMine, fetchEsteira };
