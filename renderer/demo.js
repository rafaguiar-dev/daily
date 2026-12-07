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
  const people = { 1: { name: 'Você', photo: null }, 2: { name: 'Bia Lima', photo: null }, 3: { name: 'Caio Reis', photo: null } };
  const data = () => ({ loggedIn: true, me: { id: '1', name: 'Você', photo: null }, tasks, options: { sb1: opts }, people, errors: [], updatedAt: Date.now() });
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
    onUpdate: () => {},
  };
}
