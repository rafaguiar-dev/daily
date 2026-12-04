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
  `query($ids:[ID!]){ boards(ids:$ids, limit:100){ id name columns { id title type ${field} } } }`;

async function boardsWithColumns(token, ids) {
  if (!ids.length) return [];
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
      });
    }
  }

  const subBoards = await boardsWithColumns(token, Object.keys(subToParent));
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
      linkCol: (sb.columns.find((c) => c.type === 'link' && /^link$/i.test(c.title.trim())) || null)?.id || null,
    });
  }
  return sources;
}

const ITEM_FIELDS = `id name creator { id } group { title color } parent_item { id name creator { id } group { title color } }
  column_values(ids:$cols) { id text value
    ... on StatusValue { label index is_done }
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
    // quem criou a tarefa (e a tarefa principal): é quem a gente chama de gestor
    creator: it.creator?.id ? String(it.creator.id) : null,
    parentCreator: it.parent_item?.creator?.id ? String(it.parent_item.creator.id) : null,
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
  if (src.kind === 'sub' && (src.folderCol || src.mockupCol)) await addParentLinks(token, tasks, src.folderCol, src.mockupCol);
  return tasks;
}

// Busca a "Pasta da Oferta" e o "Mockup" de cada tarefa principal (100 por vez).
async function addParentLinks(token, tasks, folderCol, mockupCol) {
  const ids = [...new Set(tasks.map((t) => t.parent?.id).filter(Boolean))];
  const cols = [folderCol, mockupCol].filter(Boolean);
  const map = {};
  for (let i = 0; i < ids.length; i += 100) {
    const d = await gql(
      token,
      `query($ids:[ID!], $cols:[String!]) { items(ids:$ids, limit:100) { id column_values(ids:$cols) { id value } } }`,
      { ids: ids.slice(i, i + 100), cols }
    );
    for (const it of d.items) {
      const url = (col) => safeJSON(it.column_values.find((c) => c.id === col)?.value).url || null;
      map[it.id] = { folder: folderCol ? url(folderCol) : null, mockup: mockupCol ? url(mockupCol) : null };
    }
  }
  for (const t of tasks) {
    if (!t.parent) continue;
    t.folder = map[t.parent.id]?.folder || null;
    t.mockup = map[t.parent.id]?.mockup || null;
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

module.exports = { MondayError, gql, getMe, getUsers, listBoards, buildSources, fetchMine, setStatus, updateColumns, getMentions };
