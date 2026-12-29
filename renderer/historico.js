// Contas do histórico (puro cálculo, sem tela): usado pela tela e pelo processo principal.
// "done" é o caderno das tarefas finalizadas: { id: [quando virou feita (ms), segundos editados, quadro, demanda + tarefa] }.
(function (root) {
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Atualiza o caderno com a lista de agora. Tarefa que sumiu do Monday (arquivada, mês antigo) continua contando;
  // a que foi reaberta sai. Se o status mudar de um "feito" pra outro, vale a primeira data.
  function mergeDone(old, tasks, now = Date.now()) {
    const out = { ...(old || {}) };
    for (const t of tasks || []) {
      const id = String(t.id);
      if (!t.status?.isDone) { delete out[id]; continue; }
      const at = Date.parse(t.status.at) || out[id]?.[0] || now;
      out[id] = [Math.min(out[id]?.[0] || Infinity, at), t.seconds || out[id]?.[1] || 0, String(t.boardId || out[id]?.[2] || ''), t.name ? `${t.parent?.name || ''}§${t.name}` : out[id]?.[3] || ''];
    }
    return out;
  }

  // Quando o quadro enche, o time cria outro e copia as demandas: a mesma tarefa fica nos dois.
  // É cópia se tem a mesma demanda e o mesmo nome em outro quadro, e foi feita na mesma época ou com o mesmo tempo.
  function unique(done) {
    const groups = {};
    const out = [];
    for (const x of Object.values(done || {}).sort((a, b) => a[0] - b[0])) {
      const g = x[3] ? (groups[x[3]] ||= []) : null;
      const twin = g?.find((k) => k[2] !== x[2] && (Math.abs(k[0] - x[0]) < 36 * 36e5 || (x[1] > 0 && k[1] === x[1])));
      if (twin) { twin[1] = Math.max(twin[1], x[1]); continue; }
      const y = [...x];
      g?.push(y);
      out.push(y);
    }
    return out;
  }

  // feriados nacionais de data fixa + Sexta-feira Santa (2 dias antes da Páscoa)
  const FIXED = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
  const easter = {};
  function goodFriday(y) {
    if (easter[y]) return easter[y];
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mon = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return (easter[y] = isoDay(new Date(y, mon - 1, day - 2)));
  }
  const isWork = (d) => { const s = isoDay(d); return d.getDay() % 6 !== 0 && !FIXED.includes(s.slice(5)) && s !== goodFriday(d.getFullYear()); };
  function workDays(from, to) {
    let n = 0;
    for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to; d.setDate(d.getDate() + 1)) if (isWork(d)) n++;
    return Math.max(n, 1);
  }

  // Um resumo por mês, do mais antigo pro atual. A média só usa os meses em que a pessoa tem registro,
  // e o primeiro mês dela conta a partir do primeiro dia com registro (não do dia 1).
  function monthly(done, now = new Date(), count = 12) {
    const list = unique(done).filter((x) => x[0] <= now.getTime() + 864e5);
    const firstOf = (l) => (l.length ? new Date(l.reduce((a, x) => Math.min(a, x[0]), Infinity)) : null);
    const first = firstOf(list);
    const firstTimed = firstOf(list.filter((x) => x[1] > 0));
    const months = [];
    for (let i = count - 1; i >= 0; i--) {
      const a = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const z = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const inM = list.filter((x) => x[0] >= a.getTime() && x[0] < z.getTime());
      const end = i === 0 ? now : new Date(z.getTime() - 1);
      const daysFrom = (f) => workDays(f && f > a && f < z ? f : a, end);
      const m = { year: a.getFullYear(), month: a.getMonth(), current: i === 0, n: inM.length, secs: inM.reduce((s, x) => s + (x[1] || 0), 0), days: daysFrom(first), timeDays: daysFrom(firstTimed) };
      m.avgSecs = m.secs / m.timeDays;
      m.avgN = m.n / m.days;
      months.push(m);
    }
    const sum = (l, k) => l.reduce((s, m) => s + m[k], 0);
    const timed = months.filter((m) => m.secs > 0);
    const worked = months.filter((m) => m.n > 0);
    return {
      months,
      first,
      time: { months: timed.length, days: sum(timed, 'timeDays'), secs: sum(timed, 'secs'), avg: timed.length ? sum(timed, 'secs') / sum(timed, 'timeDays') : 0 },
      tasks: { months: worked.length, days: sum(worked, 'days'), n: sum(worked, 'n'), avg: worked.length ? sum(worked, 'n') / sum(worked, 'days') : 0 },
    };
  }

  const api = { mergeDone, monthly, workDays, unique };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Historico = api;
})(typeof window !== 'undefined' ? window : globalThis);
