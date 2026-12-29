// Modo demonstração: só entra quando a página é aberta fora do app (num navegador comum).
// Dentro do app o window.api já existe e este arquivo não faz nada.
if (!window.api) {
  const opts = [
    { index: 5, label: 'A iniciar', color: '#7d8196', isDone: false },
    { index: 0, label: 'Em andamento', color: '#fdab3d', isDone: false },
    { index: 2, label: 'Em revisão', color: '#a25ddc', isDone: false },
    { index: 3, label: 'Parado', color: '#e2445c', isDone: false },
    { index: 1, label: 'Feito', color: '#00c875', isDone: true },
  ];
  const t0 = new Date();
  t0.setHours(0, 0, 0, 0);
  const day = (n) => {
    const d = new Date(t0);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const P1 = { id: 'p1', name: 'Funil 2 | Produto Azul | Vídeo de vendas v3 | BR | Loja | Parceiro X', group: 'Em produção COPY' };
  const P2 = { id: 'p2', name: 'Funil 1 | Produto Verde | Anúncio de 30s | US | Loja | HUB', group: 'Em produção AV' };
  const P4 = { id: 'p4', name: 'Funil 1 | Produto Azul | Anúncios | UK | Loja', group: 'Em produção de Copy' };
  const P3 = { id: 'p3', name: 'Funil 1 | Produto Lilás | Vídeo curto | UK | tradução V1', group: 'Em produção AV' };
  let id = 0;
  const mk = (parent, name, d, st) => {
    const o = opts.find((x) => x.label === st);
    return {
      id: String(++id), name, kind: 'sub', boardId: 'sb1', parentBoardId: 'b1', boardName: '| Produção de vídeos', statusCol: 'status',
      timeCol: 'numeric', linkCol: 'link', seconds: st === 'Feito' ? 170 + id * 13 : null, link: st === 'Feito' ? 'https://drive.google.com/x' : null, folder: 'https://drive.google.com/pasta', mockup: parent.id === 'p1' ? 'https://drive.google.com/mockup' : null,
      owners: name.includes('Lead') ? ['1', '2'] : ['1'], reviewers: name.includes('Kick') ? [] : ['3'],
      docs: parent.id === 'p1' ? [{ name: 'Escrita Funil VSL', url: 'https://docs.google.com/document/d/a' }, { name: 'Escrita DMP', url: 'https://docs.google.com/document/d/b' }, { name: '[Call] Revisão DMP', url: 'https://docs.google.com/document/d/c' }] : parent.id === 'p2' ? [{ name: 'Briefing de edição', url: 'https://docs.google.com/document/d/d' }] : [],
      copy: parent.id === 'p1' ? 'https://docs.google.com/document/d/a' : null,
      group: '', parent, date: d === null ? null : day(d), status: { label: o.label, index: o.index, color: o.color, isDone: o.isDone, at: o.isDone ? new Date(Date.now() - id * 3600e3).toISOString() : null }, url: null,
    };
  };
  const tasks = [
    ...['Lead 1', 'Lead 2', 'Lead 3', 'Lead 4', 'Lead 5'].map((n, i) => mk(P1, `Gerar IA: ${n}`, 4, i < 2 ? 'Em andamento' : 'A iniciar')),
    ...['Background Story', 'Emotional Story', 'Discovery Story', 'PM (Problem Mechanism)', 'SM (Solution Mechanism)', 'PBU', 'Ingredientes', 'Offer', 'Close'].map((n, i) =>
      mk(P1, `Gerar IA: ${n}`, 1, i < 3 ? 'Feito' : i === 3 ? 'Em revisão' : 'A iniciar')
    ),
    mk(P1, 'Kick off Produção (Editores)', -2, 'Feito'),
    mk(P2, 'Gerar IA: Lead 1', -1, 'Parado'),
    mk(P2, 'Gerar IA: Lead 2', 0, 'Em andamento'),
    mk(P2, 'Gerar IA: Body', 0, 'A iniciar'),
    mk(P2, 'Revisão final', 2, 'A iniciar'),
    mk(P3, 'Tradução UK', -4, 'Em andamento'),
    mk(P3, 'Gerar IA: Lead 1', 3, 'A iniciar'),
    ...['AD_01_H1_TM', 'AD_01_H2_TM', 'AD_01_H3_TM'].map((n, i) => mk(P4, `[ADS] Gerar IA: ${n}`, 0, i === 0 ? 'Feito' : i === 1 ? 'Em andamento' : 'A iniciar')),
    ...['AD_02_H1_TM', 'AD_02_H2_TM', 'AD_02_H3_TM'].map((n) => mk(P4, `[ADS] Gerar IA: ${n}`, 1, 'A iniciar')),
    mk(P4, '[ADS] Copy Remessa', 0, 'Em andamento'),
    mk(P1, 'Tempo dos Blocos (IA)', null, 'A iniciar'),
  ];
  // esteira de exemplo (modo gestão)
  const team = ['Você', 'Bia Lima', 'Caio Reis', 'Duda Prado', 'Enzo Melo', 'Flor Nunes', 'Gabi Torres', 'Bia Rocha'].map((name, i) => ({ id: String(i + 1), name, photo: null }));
  const demoEsteira = () => {
    let n = 1000;
    const st = (done, doing) => (done ? { label: 'Feito', color: '#00c875', isDone: true } : doing ? { label: 'Em andamento', color: '#fdab3d', isDone: false } : { label: 'A iniciar', color: '#7d8196', isDone: false });
    const subs = (names, from, step, doneN, doingN, owners) =>
      names.map((nm, i) => ({ id: String(++n), name: nm, owners, status: st(i < doneN, i >= doneN && i < doneN + doingN), date: from === null ? null : day(from + Math.floor(i * step)), url: null }));
    const D = (id, name, boardId, boardName, group, stages, wait = false) => ({ id, name, boardId, boardName, group, wait, url: null, subBoardId: 'sb' + boardId, stages });
    const COPY = ['Escrita do roteiro', 'Revisão do roteiro', 'Briefing de edição'];
    const IA = ['Gerar IA: Lead 1', 'Gerar IA: Lead 2', 'Gerar IA: Body', 'Gerar IA: Offer', 'Gerar IA: Close'];
    const ED = ['Editar: Lead 1', 'Editar: Lead 2', 'Editar: Body', 'Editar: Offer', 'Juntar blocos'];
    const DV = ['Configuração de página', 'Código do player', 'Revisão da página'];
    return {
      demands: [
        D('e1', 'Funil 2 | Produto Azul | Vídeo de vendas v3 | BR | Loja', 'b1', '🎬 | Produção de vídeos', 'Em produção AV', { cp: subs(COPY, -12, 2, 3, 0, ['2']), ia: subs(IA, -3, 1, 2, 2, ['1', '4']), ed: subs(ED, 3, 1.2, 0, 0, ['5']), dv: subs(DV, 10, 1, 0, 0, []) }),
        D('e2', 'Funil 1 | Produto Verde | Vídeo de vendas | US | Loja', 'b1', '🎬 | Produção de vídeos', 'Em produção AV', { cp: subs(COPY, -14, 2, 3, 0, ['3']), ia: subs(IA, -9, 1, 5, 0, ['4']), ed: subs(ED, -4, 1, 2, 1, ['5', '6']), dv: subs(DV, 6, 1, 0, 0, ['7']) }),
        D('e3', 'Funil 3 | Produto Lilás | Vídeo curto | UK | tradução V1', 'b1', '🎬 | Produção de vídeos', 'Em produção COPY', { cp: subs(COPY, -1, 2, 0, 1, ['2']), ia: subs(IA, 5, 1, 0, 0, []), ed: subs(ED, 9, 1, 0, 0, []) }),
        D('e4', 'Funil 1 | Produto Coral | Vídeo de vendas v2 | DE | Loja', 'b1', '🎬 | Produção de vídeos', 'Em produção AV', { cp: subs(COPY, -16, 2, 3, 0, ['3']), ia: subs(IA, -8, 1, 3, 1, ['1']), ed: subs(ED, -2, 1, 1, 1, ['6']), dv: subs(DV, 4, 1, 0, 0, []) }),
        D('e5', 'UPSELL | Produto Azul | UP1 | BR | Loja', 'b2', '📍 | Páginas e upsells', 'Produção de Página - Dev', { cp: subs(['Copy do upsell', 'Revisão do copy'], -10, 1, 2, 0, ['2']), ed: subs(['Editar upsell'], -6, 1, 1, 0, ['5']), dv: subs(DV, -1, 1, 0, 1, ['7', '8']) }),
        D('e6', 'UPSELL | Produto Verde | UP2 | US | Loja', 'b2', '📍 | Páginas e upsells', 'Em produção de Copy', { cp: subs(['Copy do upsell', 'Revisão do copy'], -3, 2, 0, 1, ['3']), ed: subs(['Editar upsell'], 6, 1, 0, 0, []), dv: subs(DV, 9, 1, 0, 0, []) }),
        D('e7', 'DOWNSELL | Produto Coral | DWS1 | DE | Loja', 'b2', '📍 | Páginas e upsells', 'Compliance e links', { cp: subs(['Copy'], -20, 1, 1, 0, ['2']), dv: subs(DV, -2, 2, 1, 0, ['8']) }),
        D('e8', 'Funil 4 | Produto Mel | Vídeo de vendas | BR | Loja', 'b1', '🎬 | Produção de vídeos', 'Standby', { cp: subs(COPY, null, 0, 0, 0, []), ia: subs(IA, null, 0, 0, 0, []) }, true),
      ],
      errors: [],
      people: Object.fromEntries(team.map((u) => [u.id, { name: u.name, photo: null }])),
      me: '1',
      updatedAt: Date.now(),
    };
  };
  const people = { 1: { name: 'Você', photo: null }, 2: { name: 'Bia Lima', photo: null }, 3: { name: 'Caio Reis', photo: null } };
  // últimas marcações de exemplo: duas novas agora, uma de manhã e umas antigas já vistas
  const newsOf = (t, h, seen) => ({ id: t.id, at: Date.now() - h * 3600e3, name: t.name, parent: t.parent.name, parentId: t.parent.id, board: t.boardName, date: t.date || '', url: null, seen });
  let news = null;
  const demoNews = () => (news ||= [
    ...tasks.filter((t) => t.parent.id === 'p2' && !t.status.isDone).slice(0, 2).map((t) => newsOf(t, 0.2, false)),
    ...tasks.filter((t) => t.parent.id === 'p3' && !t.status.isDone).slice(0, 1).map((t) => newsOf(t, 4, false)),
    ...tasks.filter((t) => t.parent.id === 'p1').slice(0, 3).map((t, i) => newsOf(t, 26 + i * 30, true)),
  ]);
  // histórico de exemplo: a pessoa entrou no meio de um mês, 7 meses atrás, e ficou um mês sem registrar tempo
  const demoDone = () => {
    const out = {};
    if (location.search.includes('nohist')) return out;
    [22, 48, 61, 0, 70, 66, 84].forEach((n, i) => {
      const a = new Date(t0.getFullYear(), t0.getMonth() - 7 + i, i ? 1 : 14);
      for (let k = 0; k < (n || 6); k++) out[`h${i}-${k}`] = [new Date(a.getFullYear(), a.getMonth(), a.getDate() + (k % (i ? 28 : 14)), 11).getTime(), n ? 380 + ((k * 97) % 420) + i * 45 : 0];
    });
    return out;
  };
  const data = () => ({ loggedIn: true, me: { id: '1', name: 'Você', photo: null }, tasks, options: { sb1: opts }, people, errors: [], news: location.search.includes('nonews') ? [] : demoNews(), done: demoDone(), updatedAt: Date.now() });
  window.api = {
    getTasks: async () => {
      if (location.search.includes('slow')) await new Promise((r) => setTimeout(r, 5000));
      return location.search.includes('login') ? { loggedIn: false } : data();
    },
    login: async () => ({ ok: true }),
    logout: async () => ({ ok: true }),
    listBoards: async () => ({
      boards: [
        { id: 'b1', name: '| Produção de vídeos', workspace: 'Minha empresa' },
        { id: 'b2', name: '| Demandas: Ads', workspace: 'Minha empresa' },
        { id: 'b3', name: '| Demandas: Design', workspace: 'Minha empresa' },
      ],
      selected: ['b1'],
      all: false,
    }),
    saveBoards: async () => ({ ok: true }),
    setStatus: async () => ({ ok: true }),
    finish: async () => ({ ok: true }),
    winMin: async () => {}, winMax: async () => {}, winClose: async () => {}, winState: async () => ({ max: false }), onWinState: () => {},
    getPrefs: async () => ({ sound: true, autostart: false, remind: true, version: '0.2.0', packaged: false }), setPrefs: async (p) => p,
    onSound: () => {}, onAlert: () => {}, onRemind: (fn) => { if (location.search.includes('remind')) setTimeout(fn, 3500); },
    getUpdate: async () => ({ state: 'dev' }), checkUpdate: async () => ({ state: 'dev' }), installUpdate: async () => {}, onUpdateState: () => {},
    openUrl: async () => {},
    sendSuggestion: async (t) => { await new Promise((r) => setTimeout(r, 600)); window.__lastSuggestion = t; return { ok: true }; },
    suggestWait: async () => 0,
    onHistory: () => {},
    scanHistory: async () => { await new Promise((r) => setTimeout(r, 900)); return { ok: true, done: demoDone() }; },
    saveHistory: async (png, name) => { window.__png = png; const a = document.createElement('a'); a.href = png; a.download = name + '.png'; if (!location.search.includes('nodl')) a.click(); return { ok: true }; },
    newsSeen: async (ids) => { news = demoNews().map((x) => (ids.includes(String(x.id)) ? { ...x, seen: true } : x)); return news; },
    getEsteira: async () => { await new Promise((r) => setTimeout(r, 700)); return demoEsteira(); },
    gestaoBoards: async () => ({ boards: [{ id: 'b1', name: '| Produção de vídeos', workspace: 'Minha empresa' }, { id: 'b2', name: '| Páginas e upsells', workspace: 'Minha empresa' }], selected: ['b1', 'b2'] }),
    saveGestaoBoards: async () => ({ ok: true }),
    onUpdate: () => {},
  };
}
