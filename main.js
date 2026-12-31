// Sign-in, saving and loading. The key below is the public one; the database rules decide who sees what.
(() => {
  const URL_ = 'https://wqcfobhjzxlcnwuhnvmz.supabase.co', PUB = 'sb_publishable_fgoGAi1LLcl5KoEjn4U5Bg_jDKpYZxi', KEY = 'track.v1', S = window.SYNC;
  const db = window.supabase.createClient(URL_, PUB, { auth: { storageKey: 'track.auth', detectSessionInUrl: false } });
  const $ = s => document.querySelector(s), blank = () => ({ user: null, plan: null, cursor: null, out: {}, st: null });
  let box = blank(), app = null, uid = null, busy = false, again = false, wait = null, bad = '', storeOK = true;
  try { box = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(box)); storeOK = true; } catch { storeOK = false; } };
  const late = p => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('timeout')), 15000))]);

  const status = () => { const n = Object.keys(box.out).length; return !storeOK ? 'This browser is not storing entries. Keep the page open until they are saved.' : bad === 'auth' ? 'Signed out. Sign in again to save.' : n && bad ? `${n} ${n === 1 ? 'entry' : 'entries'} not saved to your account yet. Trying again.` : n ? 'Saving' : 'Saved to your account'; };
  const show = () => { const e = $('#sync'); e.textContent = bad && Object.keys(box.out).length || !storeOK ? status() : ''; const s = $('#status'); if (s) s.textContent = status(); };

  // Called by the app after every change, with the rows that changed.
  function push(rows, st) {
    const at = new Date().toISOString();
    for (const k in rows) box.out[k] = { data: rows[k], at };
    box.st = st; keep(); show(); clearTimeout(wait); wait = setTimeout(sync, 600);
  }
  async function sync() {
    if (busy) { again = true; return; }
    if (!uid) return;
    busy = true; clearTimeout(wait);
    try {
      const sent = { ...box.out }, list = S.rows(sent);
      for (let i = 0; i < list.length; i += 200) { const { error } = await late(db.from('entries').upsert(list.slice(i, i + 200), { onConflict: 'user_id,kind,id' })); if (error) throw error; }
      // Read before clearing the queue, so a rejected older edit is replaced by the newer one.
      let hit = false, from = box.cursor ? new Date(Date.parse(box.cursor) - 10000).toISOString() : '1970-01-01T00:00:00Z', page, off = 0, top = box.cursor;
      do {
        const r = await late(db.from('entries').select('kind,id,data,deleted,edited_at,saved_at').gte('saved_at', from).order('saved_at').order('kind').order('id').range(off, off + 499));
        if (r.error) throw r.error;
        page = r.data; off += page.length;
        const p = page.find(x => x.kind === 'plan' && x.id === 'core' && !x.deleted);
        if (p && p.data.js !== box.plan) { box.plan = p.data.js; if (app) app.stale = true; }
        if (S.merge(box.st, box.out, page)) hit = true;
        for (const x of page) if (!top || x.saved_at > top) top = x.saved_at;
      } while (page.length === 500);
      box.cursor = top;
      for (const k in sent) if (box.out[k] && box.out[k].at === sent[k].at) delete box.out[k];
      bad = ''; keep();
      if (hit && app) app.refresh();
    } catch (e) { bad = e && (e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303') ? 'auth' : 'net'; wait = setTimeout(sync, 20000); }
    busy = false; show();
    if (again) { again = false; sync(); }
  }

  function loadPlan() { return new Promise((ok, no) => { const u = URL.createObjectURL(new Blob([box.plan], { type: 'text/javascript' })), s = document.createElement('script'); s.src = u; s.onload = () => { URL.revokeObjectURL(u); window.TRACK ? ok() : no(new Error('plan')); }; s.onerror = no; document.head.append(s); }); }
  const page = h => { document.body.className = 'locked'; $('main').innerHTML = h; };
  async function open() {
    if (app) return;
    if (!box.st) box.st = { sets: {}, meals: {}, adj: {}, weight: {}, rout: {}, cardio: {}, tasks: [], briefs: {} };
    if (!box.plan) { page('<div class="door"><h1>TRACK</h1><p class="m">Loading your plan</p></div>'); await sync(); }
    if (!box.plan) { page(`<div class="door"><h1>TRACK</h1><p>${bad ? 'Could not reach your account. Check your connection.' : 'You are signed in, but your plan has not been loaded yet.'}</p><button class="btn" data-g="retry">Try again</button><button class="txt" data-g="out">Sign out</button></div>`); return; }
    try { await loadPlan(); } catch { box.plan = null; box.cursor = null; keep(); page('<div class="door"><h1>TRACK</h1><p>Your plan did not load correctly.</p><button class="btn" data-g="retry">Try again</button></div>'); return; }
    document.body.className = ''; app = window.startTrack({ st: box.st, push, status, signOut: out }); sync();
  }
  function door(msg = '', email = '') {
    page(`<form class="door"><h1>TRACK</h1><label for="em"><span class="m">Email</span><input id="em" type="email" name="email" autocomplete="username" autocapitalize="none" required></label><label for="pw"><span class="m">Password</span><input id="pw" type="password" name="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn">Sign in</button></form>`);
    $('#em').value = email; $('.door .err').textContent = msg;
  }
  async function out() {
    if (Object.keys(box.out).length) { await sync(); if (Object.keys(box.out).length) return 'Some entries are not saved yet. Connect to the internet, then sign out.'; }
    try { await late(db.auth.signOut({ scope: 'local' })); } catch { }
    try { localStorage.removeItem(KEY); localStorage.removeItem('track.auth'); } catch { }
    location.hash = ''; location.reload();
  }
  document.addEventListener('submit', async e => {
    e.preventDefault(); const b = e.target.querySelector('.btn'), em = $('#em').value.trim(); if (b.disabled) return; b.disabled = true; b.textContent = 'Signing in';
    let error; try { ({ error } = await late(db.auth.signInWithPassword({ email: em, password: $('#pw').value }))); } catch (x) { error = x; }
    if (error) door(error.code === 'invalid_credentials' ? 'That email and password do not match.' : error.status === 429 ? 'Too many tries. Wait a few minutes.' : 'Could not sign in. Check your connection and try again.', em);
  });
  document.addEventListener('click', e => { const g = e.target.dataset && e.target.dataset.g; if (g === 'retry') open(); if (g === 'out') out(); });
  db.auth.onAuthStateChange((ev, s) => {
    setTimeout(() => {
      if (s) { const id = s.user.id; if (box.user && box.user !== id) box = blank(); box.user = id; uid = id; bad = ''; keep(); app ? sync() : open(); }
      else { uid = null; if (ev === 'SIGNED_OUT' && app) { bad = 'auth'; show(); location.reload(); } else if (!app) door(); }
    }, 0);
  });
  const wake = () => { if (document.visibilityState === 'visible') { if (app) { if (app.stale && !Object.keys(box.out).length) return location.reload(); app.tick(); } sync(); } };
  document.addEventListener('visibilitychange', wake); addEventListener('online', sync); addEventListener('pageshow', wake);
  setInterval(() => { if (document.visibilityState === 'visible') { if (app) app.tick(); sync(); } }, 120000);
})();
