// Opslag, foto's, reservekopie, offline gebruik en installatiehulp van de website-app.
// Alles blijft op dit toestel: er gaat niets naar een server.
(() => {
  const subs = [], bus = 'BroadcastChannel' in window ? new BroadcastChannel('sportschema') : null;
  let D = {}, link = null, ready = null; const urls = new Map();

  /* IndexedDB: 'docs' met één record per training, loop of instelling, 'photos' met de foto's */
  const open = () => link ||= new Promise((ok, no) => {
    const q = indexedDB.open('sportschema', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('docs'); q.result.createObjectStore('photos'); };
    q.onsuccess = () => { q.result.onclose = q.result.onversionchange = () => { link = null; }; ok(q.result); };
    q.onerror = () => { link = null; no(q.error); };
  });
  const tx = async (mode, work, again = true) => {
    try {
      const db = await open();
      return await new Promise((ok, no) => {
        const t = db.transaction(['docs', 'photos'], mode, {durability: 'strict'}), r = work(t.objectStore('docs'), t.objectStore('photos'));
        t.oncomplete = () => ok(r); t.onabort = t.onerror = () => no(t.error);
      });
    } catch (e) { // iOS verbreekt de verbinding soms op de achtergrond: één keer opnieuw
      link = null; if (again && e?.name !== 'QuotaExceededError') return tx(mode, work, false); throw e;
    }
  };
  const pairs = (k, v) => k.result.map((x, i) => [x, v.result[i]]);
  const readAll = async () => {
    const [a, b, c, d] = await tx('readonly', (s, p) => [s.getAllKeys(), s.getAll(), p.getAllKeys(), p.getAll()]);
    D = Object.fromEntries(pairs(a, b));
    for (const [id, blob] of pairs(c, d)) if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob));
  };
  /* foto's waar geen loop meer naar verwijst, gaan bij het opstarten weg */
  const tidy = () => {
    const used = JSON.stringify(D) + (localStorage.getItem('sport.outbox') || '') + (localStorage.getItem('sport.draft') || '');
    const old = [...urls.keys()].filter(id => !used.includes(id));
    if (old.length) tx('readwrite', (s, p) => old.forEach(id => p.delete(id))).catch(() => {});
  };
  const shot = c => ({docs: Object.keys(D).filter(k => k.startsWith(c + '/')).map(k => ({id: k.slice(c.length + 1), exists: true, data: () => D[k]})), size: 1, metadata: {fromCache: false}});
  const tell = c => { for (const [name, fn] of subs) if (!c || name === c) fn(shot(name)); };
  const write = async (path, value) => {
    const v = value && JSON.parse(JSON.stringify(value));
    try { await tx('readwrite', s => { v ? s.put(v, path) : s.delete(path); }); }
    catch (e) { throw {code: e?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unavailable', message: String(e)}; }
    if (v) D[path] = v; else delete D[path];
    bus?.postMessage(1); tell(path.split('/')[0]);
  };
  if (bus) bus.onmessage = () => readAll().then(() => tell(), () => {});

  const db = {doc: p => ({set: d => write(p, d), delete: () => write(p, null)}), collection: c => ({onSnapshot: fn => { subs.push([c, fn]); setTimeout(() => fn(shot(c)), 0); }})};
  const assets = {async upload(blob) {
    const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try { await tx('readwrite', (s, p) => { p.put(blob, id); }); } catch (e) { throw {code: e?.name === 'QuotaExceededError' ? 'quota_or_state' : 'unavailable'}; }
    urls.set(id, URL.createObjectURL(blob)); return {id};
  }};
  /* op de telefoon via het deelmenu, op de computer als download */
  const save = async (text, name, type) => {
    const f = new File([text], name, {type});
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({files: [f]})) {
      try { await navigator.share({files: [f]}); return true; } catch (e) { if (e?.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  };
  const downloads = {async save(o) { if (!await save(o.data, o.filename, 'text/csv')) throw {code: 'declined'}; return {status: 'saved'}; }};
  window.claude = {use: async n => {
    if (n === 'db') { await (ready ||= readAll().then(tidy)); navigator.storage?.persist?.().catch(() => {}); return db; }
    return {assets, downloads}[n] || null;
  }};

  const home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const DOC = /^(types|exercises|workouts|runs|settings)\/[\w-]{1,64}$/;
  window.sportWeb = {
    home, photo: id => urls.get(id) || '',
    async backup() {
      await readAll(); const [k, v] = await tx('readonly', (s, p) => [p.getAllKeys(), p.getAll()]), photos = {};
      for (const [id, blob] of pairs(k, v)) photos[id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
      const n = new Date(), day = [n.getFullYear(), n.getMonth() + 1, n.getDate()].map(x => String(x).padStart(2, '0')).join('-');
      return await save(JSON.stringify({app: 'sportschema', version: 1, date: day, docs: D, photos}), `gym-${day}.json`, 'application/json') ? day : '';
    },
    pick(fn) {
      document.getElementById('sp-file')?.remove();
      const i = document.createElement('input'); i.type = 'file'; i.id = 'sp-file'; i.accept = '.json,application/json'; i.hidden = true;
      i.onchange = async () => { const f = i.files[0]; i.remove(); if (f) fn(this.read(await f.text().catch(() => ''))); };
      document.body.append(i); i.click();
    },
    read(text) {
      try {
        const o = JSON.parse(text); if (o.app !== 'sportschema' || o.version !== 1 || !o.docs) return null;
        const docs = Object.entries(o.docs).filter(([k, v]) => DOC.test(k) && v && typeof v === 'object');
        const photos = Object.entries(o.photos || {}).filter(([k, v]) => /^[\w-]{8,64}$/.test(k) && /^data:image\/(jpeg|png|webp);base64,/.test(v));
        return {docs, photos, date: String(o.date || '')};
      } catch { return null; }
    },
    async replace(o) {
      const blobs = o.photos.map(([id, u]) => { const [h, b] = u.split(','), s = atob(b); return [id, new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], {type: h.slice(5, h.indexOf(';'))})]; });
      await tx('readwrite', (s, p) => { s.clear(); p.clear(); o.docs.forEach(([k, v]) => s.put(v, k)); blobs.forEach(([k, v]) => p.put(v, k)); });
      bus?.postMessage(1);
    }
  };

  /* Offline en updates: een nieuwe versie gaat in zodra de app even naar de achtergrond gaat */
  if ('serviceWorker' in navigator) {
    let had = !!navigator.serviceWorker.controller, reg, fresh = false;
    navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => reg = r, () => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { fresh ||= had; had = true; });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return void reg?.update().catch(() => {});
      if (fresh && !document.querySelector('dialog[open]')) location.reload();
    });
  }

  /* Vanaf het beginscherm: vensters eindigen boven het toetsenbord */
  if (home && navigator.maxTouchPoints) {
    const el = document.documentElement, vv = window.visualViewport; el.classList.add('home');
    if (vv) {
      let most = vv.height;
      vv.addEventListener('resize', () => {
        most = Math.max(most, vv.height); const kb = most - vv.height, on = kb > 120;
        el.classList.toggle('kb', on); el.style.setProperty('--kb', on ? kb + 'px' : '0px');
        if (on) { requestAnimationFrame(() => { scrollTo(0, 0); document.activeElement?.scrollIntoView?.({block: 'nearest'}); }); setTimeout(() => scrollTo(0, 0), 450); }
      });
    }
  }
  /* In Safari op de iPhone eerst uitleggen hoe de app op het beginscherm komt */
  addEventListener('DOMContentLoaded', () => {
    if (home || !('standalone' in navigator) || !navigator.maxTouchPoints || sessionStorage.getItem('sport-hier')) return;
    const b = document.createElement('section'); b.id = 'install'; b.setAttribute('aria-label', 'Op je beginscherm zetten');
    b.innerHTML = `<img src="gym-blauw-180.png" width="88" height="88" alt=""><h1>Zet Gym op je beginscherm</h1>
      <ol><li>Tik onderin op het menu met de streepjes, links van het adres, en kies <b>Deel</b>. Zie je al een vierkantje met een pijl omhoog, tik dan daarop.</li><li>Kies <b>Zet op beginscherm</b>. Staat het er niet bij, tik dan eerst rechtsonder op het pijltje omlaag.</li><li>Tik op <b>Voeg toe</b> en open de app voortaan met het icoon.</li></ol>
      <p>Begin pas met invullen in de app op je beginscherm. Wat je hier in Safari invult, komt daar niet in terecht.</p><button type="button">Toch hier bekijken</button>`;
    const rest = document.querySelectorAll('#main,#nav'); rest.forEach(e => e.inert = true);
    b.querySelector('button').onclick = () => { try { sessionStorage.setItem('sport-hier', '1'); } catch {} rest.forEach(e => e.inert = false); b.remove(); };
    document.body.append(b);
  });
})();
