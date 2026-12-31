// Turns the app's state into database rows and back. No page access, so it can be tested alone.
(function (root) {
  const split = k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };
  function flatten(st) {
    const o = {};
    for (const k in st.sets) if (st.sets[k].length) o['set|' + k] = { sets: st.sets[k] };
    for (const d in st.meals) for (const m of st.meals[d]) o[`meal|${d}|${m}`] = { on: true };
    for (const d in st.adj) for (const m in st.adj[d]) if (st.adj[d][m]) o[`adjust|${d}|${m}`] = { n: st.adj[d][m] };
    for (const d in st.weight) if (st.weight[d]) o['weight|' + d] = { lb: st.weight[d] };
    for (const d in st.rout) for (const m of st.rout[d]) o[`routine|${d}|${m}`] = { on: true };
    for (const d in st.cardio) if (st.cardio[d]) o['cardio|' + d] = { on: true };
    for (const t of st.tasks) { const { id, ...x } = t; o['task|' + id] = x; }
    for (const d in st.briefs) o['brief|' + d] = st.briefs[d];
    return o;
  }
  // Put one row into the state. data = null removes it.
  function put(st, key, data) {
    const [kind, id] = split(key), [d, m] = split(id + '|');
    const item = m.replace(/\|$/, '');
    if (kind === 'set') data ? st.sets[id] = data.sets : delete st.sets[id];
    else if (kind === 'weight') data ? st.weight[id] = data.lb : delete st.weight[id];
    else if (kind === 'cardio') data ? st.cardio[id] = true : delete st.cardio[id];
    else if (kind === 'brief') data ? st.briefs[id] = data : delete st.briefs[id];
    else if (kind === 'task') { const i = st.tasks.findIndex(t => t.id === id); if (!data) { if (i >= 0) st.tasks.splice(i, 1); } else if (i >= 0) st.tasks[i] = { ...data, id }; else st.tasks.push({ ...data, id }); }
    else if (kind === 'adjust') { const a = { ...(st.adj[d] || {}) }; data ? a[item] = data.n : delete a[item]; st.adj[d] = a; }
    else if (kind === 'meal' || kind === 'routine') { const o = kind === 'meal' ? st.meals : st.rout, a = (o[d] || []).filter(x => x !== item); if (data) a.push(item); o[d] = a; }
  }
  // Which rows differ between two flattened states.
  function changed(a, b) {
    const o = {};
    for (const k in b) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) o[k] = b[k];
    for (const k in a) if (!(k in b)) o[k] = null;
    return o;
  }
  const rows = out => Object.entries(out).map(([k, v]) => { const [kind, id] = split(k); return { kind, id, data: v.data || {}, deleted: v.data === null, edited_at: v.at }; });
  // Newest edit wins. A waiting local edit that is newer than the server's row stays.
  function merge(st, out, list) {
    let hit = false;
    for (const r of list) {
      if (r.kind === 'plan') continue;
      const k = r.kind + '|' + r.id, w = out[k];
      if (w && Date.parse(w.at) > Date.parse(r.edited_at)) continue;
      delete out[k]; const f = flatten(st)[k], n = r.deleted ? undefined : r.data;
      if (canon(f) !== canon(n)) { put(st, k, r.deleted ? null : r.data); hit = true; }
    }
    return hit;
  }
  const canon = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
  root.SYNC = { flatten, put, changed, rows, merge };
})(typeof window === 'undefined' ? globalThis : window);
