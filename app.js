window.startTrack = env => {
const T = window.TRACK, $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const I = { today: '<rect x="3" y="6" width="18" height="12" rx="6"/><rect x="7.5" y="10" width="9" height="4" rx="2"/>', train: '<path d="M7 7v10M4 9.5v5M17 7v10M20 9.5v5M7 12h10"/>', food: '<path d="M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21V3c-2.5 1-3.5 4-3.5 9H17"/>', plan: '<path d="M4 6.5l1.5 1.5L8 5M4 13.500l1.5 1.5L8 12M12 7h8M12 14h8M12 20h8"/>' };
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const BW = ['tue1', 'tue5b', 'wed5a', 'thu2a', 'fri4a']; // start at bodyweight
let TODAY = T.local();
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = d => `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}`, short = d => DAYS[T.dow(d)].slice(0, 3);
const EMPTY = { brief: '', events: [], listen: [], news: {} };
const link = u => /^https:\/\//.test(u) ? esc(u) : '#';
let st, view = 'today', day = TODAY, sel = null, draft = null, edit = null, undoFn = null, tt, timer = null, taskEdit = null, err = '', wDraft = '', nt = { title: '', due: TODAY, area: 'Career' }, open = {}, how = {}, feed = '', note = '';
st = env.st;
const toast = (m, f) => { undoFn = f || null; $('#toast').innerHTML = `<span>${esc(m)}</span>${f ? '<button data-a="undo">Undo</button>' : ''}`; clearTimeout(tt); tt = setTimeout(() => $('#toast').innerHTML = '', 6000); };
const change = (m, fn) => {
  const was = JSON.parse(JSON.stringify(SYNC.flatten(st))); fn(); const now = SYNC.flatten(st), d = SYNC.changed(was, now); env.push(d, st); draw();
  if (m) toast(m, () => { const back = {}; for (const k in d) { back[k] = k in was ? was[k] : null; SYNC.put(st, k, back[k]); } timer = null; draft = null; sel = null; env.push(back, st); draw(); });
};
// Today's brief, or the latest one before it.
const brief = () => { const d = Object.keys(st.briefs).filter(x => x <= TODAY).sort().pop(); return d ? { ...EMPTY, ...st.briefs[d], day: d } : { ...EMPTY, day: '' }; };

const check = (a, id, on, title, sub, right) => `<li><button class="row" data-a="${a}" data-id="${esc(id)}" aria-pressed="${on}"><span class="box">${tick}</span><span><span class="t">${esc(title)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="m">${right || ''}</span></button></li>`;

const chev = '<svg class="cv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
function vToday() {
  const DAY = brief(), old = DAY.day && DAY.day !== TODAY, keys = Object.keys(DAY.news); if (!DAY.news[feed]) feed = keys[0] || '';
  const p = T.progress(st, TODAY), r = T.routine(TODAY), did = st.rout[TODAY] || [];
  const due = st.tasks.filter(t => t.due && t.due <= TODAY && !(t.done && t.done < TODAY)), q = T.QUOTES[Math.abs(T.diff('2027-01-01', TODAY)) % T.QUOTES.length];
  const lane = (k, l, x) => `<button data-a="go" data-id="${k === 'tasks' ? 'plan' : k}"><span>${l}</span><span class="n">${x.done}<span class="m">/${x.total}</span></span><i><b style="width:${Math.min(100, x.pct * 100)}%"></b></i></button>`;
  const step = s => { const on = did.includes(s[0]), o = !!how[s[0]]; return `<li class="st"><button class="ck" data-a="rout" data-id="${s[0]}" aria-pressed="${on}" aria-label="Done: ${esc(s[1])}"><span class="box">${tick}</span></button><button class="op" data-a="how" data-id="${s[0]}" aria-expanded="${o}"><span class="t">${esc(s[1])}</span><span class="m">${s[2] ? s[2] + ' min' : ''}</span>${chev}</button>${o ? `<ul class="how">${s[3].map(x => { const [a, ...b] = x.split(': '); return `<li>${b.length ? `<span>${esc(a)}</span> <span class="m">${esc(b.join(': '))}</span>` : esc(x)}</li>`; }).join('')}</ul>` : ''}</li>`; };
  const grp = g => `<details data-k="${g.id}" ${open[g.id] ? 'open' : ''}><summary><span><span class="gt">${g.name}</span><small class="m">${g.at}</small></span><span class="n m">${g.steps.filter(s => did.includes(s[0])).length}/${g.steps.length}</span>${chev}</summary><ul>${g.steps.map(step).join('')}</ul></details>`;
  const c = st.cardio[TODAY] ? 1 : 0, tr = p.train.total ? p.train : { done: c, total: 1, pct: c };
  return `<header><h1>${DAYS[T.dow(TODAY)]}</h1><span class="m">${nice(TODAY)}</span></header>
  <p class="lead">${DAY.brief && !old ? esc(DAY.brief) : 'This morning\u2019s brief is not in yet.'}</p>${TODAY < T.START ? `<p class="m" style="margin:8px 4px 0">Your plan starts ${nice(T.START)}. Look around until then.</p>` : ''}
  <div class="cols"><div>
  <section><h2>Schedule</h2><div class="panel tl">${old || !DAY.events.length ? '<p class="m none">Nothing here yet.</p>' : DAY.events.map(e => e[2] ? `<button class="at" data-a="go" data-id="${esc(e[2])}"><span class="n">${esc(e[0])}</span><span>${esc(e[1])}</span>${chev}</button>` : `<div class="at"><span class="n">${esc(e[0])}</span><span>${esc(e[1])}</span></div>`).join('')}</div></section>
  <section><h2>Due today</h2><div class="panel">${due.length ? `<ul>${due.map(t => check('done', t.id, !!t.done, t.title, t.due < TODAY ? 'Was due ' + nice(t.due) : t.area)).join('')}</ul>` : '<p class="m none">Nothing due. Add tasks in Plan.</p>'}</div></section>
  <section id="routine"><h2>Routines</h2><div class="panel">${r.map(grp).join('')}</div></section></div>
  <div><section><h2>So far today</h2><div class="panel lanes">${lane('train', 'Workout', tr)}${lane('food', 'Food', p.food)}${lane('routine', 'Routines', p.routine)}${lane('tasks', 'Tasks', p.tasks)}</div></section>
  ${keys.length || DAY.listen.length ? `<section class="news"><h2>News${old ? ' from ' + nice(DAY.day) : ''}</h2><div class="listen">${DAY.listen.map(l => `<a href="${link(l[4])}" target="_blank" rel="noopener"><span class="pl"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg></span><span><span class="t">${esc(l[0])}</span><small class="m">${esc(l[1])}, ${esc(l[3])}</small></span></a>`).join('')}</div>
  ${keys.length ? `<div class="panel"><div class="seg" role="group" aria-label="News topic">${Object.entries(DAY.news).map(([k, v]) => `<button data-a="feed" data-id="${esc(k)}" aria-pressed="${k === feed}">${esc(v[0])}</button>`).join('')}</div><ul>${DAY.news[feed][1].map(n => `<li><a href="${link(n[3])}" target="_blank" rel="noopener"><span class="t">${esc(n[0])}</span><span class="m">${esc(n[1])}</span><small>${esc(n[2])}</small></a></li>`).join('')}</ul></div>` : ''}</section>` : ''}
  <blockquote>${esc(q[0])}<footer>${esc(q[1])}</footer></blockquote></div></div>`;
}
function cur() { const ex = T.WORKOUTS[T.dow(day)].ex; return ex.find(e => e.id === sel) || T.next(st, day, ex) || ex[0]; }
function vTrain() {
  const w = T.WORKOUTS[T.dow(day)], mon = T.monday(day), total = w.ex.reduce((a, e) => a + T.setsFor(e, day), 0), done = w.ex.reduce((a, e) => a + Math.min(T.setsFor(e, day), T.logged(st, day, e.id).length), 0);
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = T.add(mon, i), x = T.WORKOUTS[T.dow(d)].ex, dn = x.length ? x.every(e => T.logged(st, d, e.id).length >= T.setsFor(e, d)) : st.cardio[d]; return `<button data-a="day" data-id="${d}" aria-pressed="${d === day}" class="${dn ? 'dn' : ''}" aria-label="${DAYS[T.dow(d)]} ${nice(d)}, ${T.WORKOUTS[T.dow(d)].name}${dn ? ', done' : ''}">${short(d)}<span class="n">${+d.slice(8)}</span></button>`; }).join('');
  const cardio = `<div class="panel"><ul>${check('cardio', day, !!st.cardio[day], w.cardio, 'Easy pace, where you can still talk')}</ul></div>`;
  let body = `<p>No lifting today.</p><section><h2>Cardio</h2>${cardio}</section>`;
  if (w.ex.length) {
    const e = cur(), l = T.logged(st, day, e.id), n = T.setsFor(e, day), adv = T.advice(st, day, e), allDone = done >= total, i = edit ?? l.length;
    if (!draft || draft.id !== e.id) { const s = edit != null ? l[edit] : l[l.length - 1]; draft = { id: e.id, w: s ? s.w : adv.w ?? (BW.includes(e.id) ? 0 : ''), r: s ? s.r : adv.r }; }
    const g = w.ex.filter(o => T.group(o) === T.group(e) && o.id !== e.id)[0];
    const full = edit == null && l.length >= n;
    const st2 = (k, lab, mode) => `<div class="step"><button data-a="${k}-" aria-label="${lab} down">&minus;</button><label for="${k}">${lab}<input id="${k}" data-c="${k}" inputmode="${mode}" autocomplete="off" value="${esc(draft[k])}" placeholder="0"></label><button data-a="${k}+" aria-label="${lab} up">+</button></div>`;
    body = `<div class="cols"><div>${allDone && edit == null ? `<div class="focus"><h2>${w.name} done</h2><p class="m">${total} sets logged. ${st.cardio[day] ? 'Cardio done too.' : 'Finish with cardio below.'}</p></div>` : `<div class="focus"><h2>${esc(e.name)}</h2><p class="m">${n} sets of ${e.lo} to ${e.hi}${e.side ? ' ' + e.side : ''}, ${e.rir} reps left in the tank</p><p class="m">${esc(e.cue)}</p>${g ? `<p class="m">Superset with ${esc(g.name.toLowerCase())}</p>` : ''}
      <div class="pills">${Array.from({ length: Math.max(n, l.length) }, (_, k) => l[k] ? `<button class="n d ${edit === k ? 'c' : ''}" data-a="edit" data-id="${k}" aria-label="Edit set ${k + 1}">${l[k].w || 'BW'} \u00d7 ${l[k].r}</button>` : `<span class="${k === i ? 'c' : ''}">Set ${k + 1}</span>`).join('')}</div>
      <div class="two">${st2('w', 'Pounds', 'decimal')}${st2('r', 'Reps', 'numeric')}</div>${err ? `<p class="err" role="alert">${err}</p>` : ''}
      <button class="btn" data-a="log">${edit != null ? 'Save set ' + (edit + 1) : full ? 'Log an extra set' : 'Log set ' + (l.length + 1)}</button>${edit != null ? '<button class="txt" data-a="delset">Delete this set</button> <button class="txt" data-a="noedit">Cancel</button>' : ''}
      <p class="tip">${esc(adv.text)}${T.firstWeek(day) && !T.last(st, day, e.id) ? ' Stop one rep earlier than usual this week.' : ''}</p></div>`}
      </div><div><section><div class="sh"><h2>Exercises</h2><span class="m n">${done}/${total} sets</span></div><div class="panel"><ul>${w.ex.map(x => { const c = T.logged(st, day, x.id).length, m = T.setsFor(x, day); return `<li><button class="ex" data-a="sel" data-id="${x.id}" ${x.id === e.id && !(allDone && edit == null) ? 'aria-current="true"' : ''}><span class="n">${x.n}</span><span>${esc(x.name)}</span>${c >= m ? `<span class="box y" aria-label="done">${tick}</span>` : `<span class="m n">${c}/${m}</span>`}</button></li>`; }).join('')}</ul></div></section><section><h2>Cardio</h2>${cardio}</section></div></div>`;
  }
  return `<header><h1>${w.name}</h1><span class="m">${T.deload(day) ? 'Easy week' : T.firstWeek(day) ? 'Week 1' : ''}</span></header><div class="days">${days}</div>${body}`;
}
function chart() {
  const d = Array.from({ length: 14 }, (_, i) => T.add(TODAY, i - 13)), pts = d.map((x, i) => [i, st.weight[x]]).filter(p => p[1]);
  if (pts.length < 2) return '<p class="m" style="margin-top:12px">Weigh in on two mornings to see your trend.</p>';
  const v = pts.map(p => p[1]), lo = Math.min(...v) - .5, hi = Math.max(...v) + .5, W = Math.max(280, Math.min(480, innerWidth - 40)), x = i => 6 + i * (W - 54) / 13, y = n => 126 - (n - lo) / (hi - lo) * 108;
  const e = pts[pts.length - 1];
  return `<div class="wt"><svg viewBox="0 0 ${W} 150" role="img" aria-label="Weight, last 14 days. Latest ${e[1]} pounds"><path d="M0 134H${W}" stroke="#2a2f37"/><polyline fill="none" stroke="#7fb0f2" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => x(p[0]) + ',' + y(p[1])).join(' ')}"/>${pts.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="${p === e ? 5 : 3}" fill="${p === e ? '#eceff3' : '#7fb0f2'}"/>`).join('')}<text x="${x(e[0]) + 9}" y="${y(e[1]) + 5}" fill="#eceff3" font-size="14">${e[1]}</text><text x="${x(pts[0][0])}" y="149" fill="#99a2ae" font-size="13">${nice(d[pts[0][0]])}</text><text x="${x(13)}" y="149" text-anchor="end" fill="#99a2ae" font-size="13">Today</text></svg></div>`;
}
function vFood() {
  const f = T.food(st, TODAY), eat = st.meals[TODAY] || [], a = T.weight(st, TODAY), P = f.t.p, left = Math.max(0, 165 - P);
  return `<header><h1>Food</h1><span class="m"><span class="n">${f.hit}</span> of 5 minimums</span></header><div class="cols"><div>
  <div class="panel pad"><p><span class="n big">${P}</span> <span class="m">g protein</span></p><div class="bar"><i style="width:${Math.min(100, P / 1.65)}%"></i></div><p class="m">${left ? `${left} g to go. Target 165 to 175.` : 'Protein target hit.'}</p></div>
  <section><h2>Meals</h2><div class="panel"><ul>${MEAL(eat)}</ul></div></section>
  <section><h2>Daily minimums</h2><div class="panel">${T.MINS.map(m => { const v = f.t[m.id], ok = v >= m.goal; return `<div class="min"><span>${m.name}</span><span class="n ${ok ? 'ok' : ''}">${v}<span class="m">/${m.goal}${m.unit}</span></span><button data-a="adj" data-id="${m.id}" data-n="-1" aria-label="Less ${m.name.toLowerCase()}">&minus;</button><button data-a="adj" data-id="${m.id}" data-n="1" aria-label="More ${m.name.toLowerCase()}">+</button></div>`; }).join('')}</div><p class="m note">Meals fill these in. Adjust when you eat something else.</p></section></div>
  <div><section><h2>Body weight</h2><div class="panel pad">${a ? `<p><span class="n big">${a.avg.toFixed(1)}</span> <span class="m">lb, ${a.n}-day average</span></p>` : ''}${chart()}<div class="wf"><label for="bw"><span class="m">This morning, in pounds</span><input id="bw" data-c="bw" inputmode="decimal" autocomplete="off" placeholder="172.0" value="${esc(wDraft || st.weight[TODAY] || '')}"></label><button class="btn" data-a="bw" style="align-self:end">Save</button></div>${err ? `<p class="err" role="alert">${err}</p>` : ''}<p class="m" style="margin-top:12px">${esc(T.BULK)}</p></div></section></div></div>`;
}
const MEAL = eat => T.MEALS.map(m => check('meal', m.id, eat.includes(m.id), m.name, m.what(T.dow(TODAY)), `<span class="n">${m.p} g</span>`)).join('');
const AREAS = ['Career', 'School', 'Health', 'Home', 'Personal'], opts = s => AREAS.map(a => `<option ${a === s ? 'selected' : ''}>${a}</option>`).join('');
const form = (id, t, b) => `<div class="addf"><label for="${id}t"><span class="m">Task</span><input id="${id}t" data-c="${id}t" maxlength="140" autocomplete="off" placeholder="Call the dental clinic" value="${esc(t.title)}"></label><div class="r"><label for="${id}d"><span class="m">Due</span><input id="${id}d" data-c="${id}d" type="date" value="${esc(t.due || '')}"></label><label for="${id}a"><span class="m">Area</span><select id="${id}a" data-c="${id}a">${opts(t.area)}</select></label><button class="btn" data-a="${id}save" style="align-self:end">${b}</button></div>${err ? `<p class="err" role="alert">${err}</p>` : ''}</div>`;
function vPlan() {
  const live = st.tasks.filter(t => !t.done || t.done === TODAY).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const gates = T.GATES.filter(g => g[1] >= TODAY);
  const row = t => taskEdit && taskEdit.id === t.id ? `<li style="padding:10px 0">${form('e', taskEdit, 'Save')}<button class="txt" data-a="deltask">Delete task</button> <button class="txt" data-a="canceltask">Cancel</button></li>` : `<li class="tr ${t.done ? 'x' : ''}"><button data-a="done" data-id="${esc(t.id)}" aria-pressed="${!!t.done}" aria-label="Done: ${esc(t.title)}"><span class="box">${tick}</span></button><button class="o" data-a="opentask" data-id="${esc(t.id)}" aria-label="Edit ${esc(t.title)}"><span class="t">${esc(t.title)}</span><small class="m">${esc(t.area)}</small></button><span class="m">${t.due ? (t.due === TODAY ? 'Today' : short(t.due) + ' ' + nice(t.due)) : ''}</span></li>`;
  return `<header><h1>Plan</h1></header><div class="cols"><div>${taskEdit ? '' : form('n', nt, 'Add')}${['Overdue', 'Today', 'Next 7 days', 'Later', 'Someday'].map(g => { const a = live.filter(t => T.when(t, TODAY) === g); return a.length ? `<div class="g ${g === 'Overdue' ? 'late' : ''}"><h2>${g}</h2><div class="panel"><ul>${a.map(row).join('')}</ul></div></div>` : ''; }).join('')}${live.length ? '' : '<p class="m" style="margin-top:24px">No open tasks. Add the next thing you need to do.</p>'}</div>
  <div><section><h2>Days until</h2><div class="panel pad gate">${gates.map(g => `<p><span class="n">${T.diff(TODAY, g[1])}</span>${g[0]}<br><span class="m">${nice(g[1])}</span></p>`).join('')}</div></section></div></div>
  <div class="foot"><p id="status">${env.status()}</p>${note ? `<p class="err" role="alert">${esc(note)}</p>` : ''}<button class="txt" data-a="copy">Copy my data</button><button class="txt" data-a="signout">Sign out</button></div>`;
}
const V = { today: vToday, train: vTrain, food: vFood, plan: vPlan };
function draw(top) {
  const m = $('main'), y = m.scrollTop, a = document.activeElement, fid = a && a.id, fa = a && a.dataset && a.dataset.a, fd = fa && a.dataset.id, fn = fa && a.dataset.n;
  document.querySelectorAll('nav button').forEach(b => b.dataset.id === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  m.innerHTML = `<div>${V[view]()}</div>`; m.scrollTop = top ? 0 : y; bar();
  if (top) return;
  const f = fid && fid !== 'app' ? document.getElementById(fid) : fa ? [...m.querySelectorAll(`[data-a="${fa}"]`)].find(b => b.dataset.id === fd && b.dataset.n === fn) : null;
  if (f) f.focus({ preventScroll: true });
}
function bar() {
  const r = $('.rest'); if (!timer) { r.innerHTML = ''; return; }
  const left = Math.ceil((timer.end - Date.now()) / 1000);
  if (left <= -20) { timer = null; r.innerHTML = ''; return; }
  const t = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Go';
  if (!r.firstChild) r.innerHTML = '<span><span class="n"></span> <span></span></span><button data-a="more">+30 sec</button><button data-a="skip">Skip</button><i></i>';
  r.querySelector('.n').textContent = t; r.querySelector('span>span:last-child').textContent = left > 0 ? 'rest' : timer.nx; r.querySelector('i').style.width = Math.max(0, left / timer.len * 100) + '%';
}
setInterval(bar, 250);
const go = (v, push) => { if (!V[v]) v = 'today'; view = v; err = ''; edit = null; draft = null; sel = null; taskEdit = null; note = ''; if (v === 'train') day = TODAY; draw(true); if (push && location.hash !== '#' + v) try { location.hash = v; } catch { } };
const toggle = (o, id) => { const a = o[TODAY] || []; o[TODAY] = a.includes(id) ? a.filter(x => x !== id) : [...a, id]; };
const A = {
  go: id => { if (id === 'routine') { document.getElementById('routine').scrollIntoView({ block: 'start' }); return; } go(id, 1); },
  how: id => { how[id] = !how[id]; draw(); }, feed: id => { feed = id; draw(); },
  undo: () => { const f = undoFn; undoFn = null; $('#toast').innerHTML = ''; if (f) f(); },
  day: id => { day = id; sel = null; draft = null; edit = null; err = ''; draw(); }, sel: id => { sel = id; draft = null; edit = null; err = ''; draw(); $('main').scrollTop = 0; },
  edit: id => { sel = cur().id; edit = +id; draft = null; err = ''; draw(); }, noedit: () => { edit = null; draft = null; err = ''; draw(); },
  delset: () => { const e = cur(), i = edit; edit = null; draft = null; err = ''; change('Set deleted', () => { const k = T.key(day, e.id); st.sets[k] = st.sets[k].filter((_, x) => x !== i); }); },
  'w-': () => bump('w', -5), 'w+': () => bump('w', 5), 'r-': () => bump('r', -1), 'r+': () => bump('r', 1),
  log: () => {
    const ex = T.WORKOUTS[T.dow(day)].ex, e = cur(), w = T.num(draft.w, 0, 1500), r = T.num(draft.r, 1, 200);
    if (w === null || r === null || r % 1) { err = w === null ? 'Enter a weight. Use 0 for bodyweight.' : 'Enter whole reps from 1 to 200.'; draw(); return; }
    err = ''; const was = edit; let nm = '';
    change(was != null ? 'Set saved' : 'Set logged', () => {
      const k = T.key(day, e.id), a = [...(st.sets[k] || [])]; if (was != null) a[was] = { w, r }; else a.push({ w, r }); st.sets[k] = a; edit = null; draft = null;
      if (was == null) { const s = T.restAfter(st, day, ex, e), n = T.next(st, day, ex); sel = null; nm = n ? n.name : ''; timer = s && n ? { end: Date.now() + s * 1000, len: s, nx: n.name } : null; }
    });
  },
  cardio: id => change('', () => { st.cardio[id] = !st.cardio[id]; }), skip: () => { timer = null; bar(); }, more: () => { timer.end = Math.max(Date.now(), timer.end) + 30000; timer.len += 30; bar(); },
  meal: id => change('', () => toggle(st.meals, id)), rout: id => change('', () => toggle(st.rout, id)),
  adj: (id, b) => change('', () => { const m = T.MINS.find(x => x.id === id), now = T.food(st, TODAY).t[id], d = Math.max(-now, m.step * +b.dataset.n), a = st.adj[TODAY] = { ...(st.adj[TODAY] || {}) }; a[id] = (a[id] || 0) + d; }),
  bw: () => { const v = T.num($('#bw').value, 80, 500); if (v === null) { err = 'Enter a weight from 80 to 500.'; draw(); return; } err = ''; wDraft = ''; change('Weight saved', () => { st.weight[TODAY] = Math.round(v * 10) / 10; }); },
  done: id => { const t = st.tasks.find(x => x.id === id); if (t) change(t.done ? '' : 'Task done', () => { const x = st.tasks.find(x => x.id === id); x.done = x.done ? '' : TODAY; }); },
  nsave: () => { const s = nt.title.trim(); if (!s) { err = 'Name the task first.'; draw(); $('#nt').focus(); return; } err = ''; const t = { ...nt, title: s, id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), done: '' }; nt = { ...nt, title: '' }; change('Task added', () => st.tasks.push(t)); },
  opentask: id => { err = ''; taskEdit = { ...st.tasks.find(t => t.id === id) }; draw(); $('#et').focus({ preventScroll: true }); }, canceltask: () => { taskEdit = null; err = ''; draw(); },
  esave: () => { const t = taskEdit; if (!t.title.trim()) { err = 'Name the task first.'; draw(); return; } err = ''; taskEdit = null; change('Task saved', () => { const i = st.tasks.findIndex(x => x.id === t.id); if (i >= 0) st.tasks[i] = { ...t, title: t.title.trim() }; }); },
  deltask: () => { const id = taskEdit.id; taskEdit = null; err = ''; change('Task deleted', () => { st.tasks = st.tasks.filter(t => t.id !== id); }); },
  signout: async () => { note = await env.signOut() || ''; if (note) draw(); },
  copy: () => { const s = JSON.stringify(st); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('Data copied'), () => toast('This browser blocked copying')); }
};
function bump(k, n) { const v = T.num(draft[k] === '' ? 0 : draft[k], 0, 1500) ?? 0; draft[k] = Math.max(k === 'r' ? 1 : 0, Math.round((v + n) * 10) / 10); err = ''; $('#' + k).value = draft[k]; }
const C = { w: v => draft.w = v, r: v => draft.r = v, bw: v => wDraft = v, nt: v => nt.title = v, nd: v => nt.due = v, na: v => nt.area = v, et: v => taskEdit.title = v, ed: v => taskEdit.due = v, ea: v => taskEdit.area = v };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.id, b); });
document.addEventListener('input', e => { const c = e.target.dataset.c; if (c && C[c]) C[c](e.target.value); });
document.addEventListener('focusin', e => { if (e.target.closest('.step')) e.target.select?.(); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; const a = { w: 'log', r: 'log', bw: 'bw', nt: 'nsave', et: 'esave' }[e.target.id]; if (a) { e.preventDefault(); A[a](); } });
document.addEventListener('toggle', e => { const k = e.target.dataset?.k; if (k) open[k] = e.target.open; }, true);
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== view) go(v); });
$('nav').innerHTML = '<b>TRACK</b>' + [['today', 'Today'], ['train', 'Train'], ['food', 'Food'], ['plan', 'Plan']].map(([k, l]) => `<button data-a="go" data-id="${k}">${ic(k)}<span>${l}</span></button>`).join('');
const typing = () => /^(INPUT|SELECT)$/.test(document.activeElement?.tagName);
let pend = false;
const refresh = () => { if (typing()) { pend = true; return; } pend = false; draw(); };
document.addEventListener('focusout', () => setTimeout(() => { if (pend) refresh(); }, 300));
const roll = () => { const d = T.local(); if (d !== TODAY) { if (nt.due === TODAY) nt.due = d; if (day === TODAY) { day = d; sel = null; draft = null; edit = null; } TODAY = d; how = {}; refresh(); } };
go(location.hash.slice(1));
return { refresh, tick: roll, stale: false };
};
