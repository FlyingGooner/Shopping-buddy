// Shopping buddy – inga externa anrop, bara localStorage. Se CLAUDE.md. Vyer i views/*.js, delat tillstånd i ui.js,
// Bakåt-logik i nav.js. Samma struktur som Task buddy (Stress-control/app.js). Rendering: el()/textContent – aldrig innerHTML.
import { save, loadFailed, cleanText, parseEntry, lookup, guessCat, rememberOwn, addItem, newList, newStore, storeOf, finishList, moveItems, copyList,
  trashList, restoreList, purgeTrash, saveTemplate, applyTemplate, importLines, listText, catById, storeOrder, left, activeLists, roomFor, norm, validDate,
  addDays, nextSaturday, parsePrice, priceText, COLOR_IDS, TYPE_IDS, TYPES, CAT_IDS, UNITS, TRASH_DAYS, LIM, NAME_CHARS, STORE_CHARS, NOTE_CHARS, STORAGE_QUOTA, storageUsed } from './store.js';
import { today, S, setOpen, el, cur, itemName } from './ui.js';
import { qrMatrix } from './qr.js';
import { topLayer, layerDepth, closeTop } from './nav.js';
import { viewLists, viewNewList, QUICK } from './views/lists.js';
import { viewList, addResults, results, suggest, itemGroups, suggBox } from './views/list.js';
import { viewShop } from './views/shop.js';
import { viewHistory, historyList } from './views/history.js';
import { viewSettings, viewStore } from './views/settings.js';
import { viewTrash } from './views/trash.js';
import { initData, saveBackup, maybeAskBackup, readBackup, openImport, rememberPassword, copyPassword, ownPassword } from './views/data.js';

const CONFIG = { startView: 'lists', tickMs: 320, undoMs: 5000, longPressMs: 550, swipePx: 70 };
document.getElementById('version').textContent = 'v' + self.APP_VERSION;
const app = document.getElementById('app');
const tabbar = document.querySelector('.tabbar');
const errText = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };

/* ---------- Statusrad (#status) – bara fasta texter ---------- */
let saveFailed = false;
const SAVE_MSG = 'Ändringen sparades inte – lagringen är full eller blockerad. Spara en backup-fil och rensa Historik eller papperskorgen (Inställningar).';
let saves = 0;
function persist() {
  if (!save(S.state)) { status(SAVE_MSG, true); return; }
  if (saveFailed) updateOnline();
  if (++saves % 20 === 1 && storageUsed() > STORAGE_QUOTA * 0.9) snackbar('Lagringen är nästan full – rensa Historik eller papperskorgen', null, null, 6000);
}
function status(text, isError = false) {
  const s = document.getElementById('status');
  s.textContent = text; s.classList.toggle('error', isError); saveFailed = isError;
}
const LOAD_MSG = 'Den sparade datan gick inte att läsa. En kopia av den finns kvar i webbläsaren. Spara en backup-fil av det du lägger in nu.';
function updateOnline() {
  if (loadFailed()) { status(LOAD_MSG, true); saveFailed = false; return; }
  status(navigator.onLine ? '' : 'Offline – allt fungerar ändå, data finns på enheten.');
}
addEventListener('online', updateOnline);
addEventListener('offline', updateOnline);
updateOnline();

/* ---------- Snackbar (Ångra) ---------- */
let snackTimer = null;
function snackbar(text, actionText, action, ms = CONFIG.undoMs) {
  const bar = document.getElementById('snackbar'), btn = document.getElementById('snack-action');
  document.getElementById('snack-text').textContent = text;
  btn.hidden = !actionText; btn.textContent = actionText || '';
  btn.onclick = () => { bar.hidden = true; if (action) action(); };
  bar.hidden = false;
  clearTimeout(snackTimer);
  if (ms) snackTimer = setTimeout(() => { bar.hidden = true; }, ms);
}
// QR-läsning (2026-12-08): kameran visas i #qr-scan tills en QR-kod hittas; texten läggs i Importera text.
let scan = null;
function stopScan() {
  if (!scan) return;
  clearTimeout(scan.timer); scan.stream?.getTracks().forEach((t) => t.stop()); scan = null;
  const box = document.getElementById('qr-scan'); if (box) { box.replaceChildren(); box.hidden = true; }
}
async function startScan() {
  const box = document.getElementById('qr-scan'); if (!box || scan) return;
  const video = el('video', { class: 'qr-video', autoplay: true, muted: true, playsinline: true });
  box.replaceChildren(video, el('p', { class: 'muted small', text: 'Rikta kameran mot QR-koden.' }), el('button', { class: 'btn-text', 'data-act': 'qrstop', text: 'Avbryt' }));
  box.hidden = false;
  const me = scan = { stream: null, timer: 0 };
  try {
    me.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (scan !== me) { me.stream.getTracks().forEach((t) => t.stop()); return; }
    video.srcObject = me.stream; await video.play().catch(() => {});
    const det = new self.BarcodeDetector({ formats: ['qr_code'] });
    const tick = async () => {
      if (scan !== me) return;
      const codes = await det.detect(video).catch(() => []);
      const raw = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim())?.rawValue;
      if (raw) {
        stopScan();
        const ta = document.getElementById('imp-text');
        if (ta) { ta.value = (ta.value ? ta.value + '\n' : '') + raw.slice(0, 20000); ta.focus(); }
        return;
      }
      me.timer = setTimeout(tick, 250);
    };
    tick();
  } catch {
    stopScan();
    snackbar(self.I18N.tr('Kameran gick inte att starta. Klistra in texten i stället.'), null, null, 4000);
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopScan(); });
const undoTo = (before) => () => { S.state = JSON.parse(before); persist(); render(); };
function withUndo(label, change) {
  const before = JSON.stringify(S.state);
  change(); persist(); render();
  snackbar(label, 'Ångra', undoTo(before));
}

/* ---------- Bekräfta radering (#del-dialog) ---------- */
let delAction = null;
function confirmDelete(title, text, action) {
  document.getElementById('del-title').textContent = title;
  document.getElementById('del-text').textContent = text;
  delAction = action;
  document.getElementById('del-dialog').showModal();
  document.getElementById('del-cancel').focus();
}
document.getElementById('del-ok').addEventListener('click', () => { const a = delAction; delAction = null; if (a) a(); });
document.getElementById('del-dialog').addEventListener('close', () => { delAction = null; });

/* ---------- Router ---------- */
const VIEWS = {
  lists: () => (S.open ? viewList() : S.newList ? viewNewList() : viewLists()),
  shop: () => viewShop(),
  history: () => (S.open ? viewList() : viewHistory()),
  settings: () => (S.storeEdit ? viewStore() : S.trash ? viewTrash() : viewSettings()),
};
let view = CONFIG.startView;
// Aldrig blank skärm: ett fel i en vy ger en felruta med väg vidare.
function render() {
  stopScan();   // en omritning tar bort kameran (t.ex. Bakåt från Importera text)
  app.dataset.view = view;
  try { app.replaceChildren(...[VIEWS[view]()].flat(Infinity).filter(Boolean)); }
  catch (e) {
    app.replaceChildren(el('section', { class: 'card err-card' }, el('h2', { text: 'Något gick fel' }),
      el('p', { text: 'Vyn kunde inte visas. Din data är kvar. Prova att ladda om, eller spara en backup-fil under Inställningar → Allmänt → Data.' }),
      el('p', { class: 'muted small', 'data-no-tr': '', text: String(e?.message || e).slice(0, 200) }),
      el('button', { class: 'primary', 'data-act': 'reload', text: 'Ladda om' })));
  }
  for (const t of tabbar.querySelectorAll('[data-view]')) {
    const on = t.dataset.view === view;
    t.classList.toggle('on', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }
  updateBadge();
  syncHistory();
  wakeLock();
}
function updateBadge() {
  const tab = tabbar.querySelector('[data-view="lists"]'), na = activeLists(S.state).filter((l) => l.date && l.date <= today() && left(l)).length;
  let bd = tab.querySelector('.tab-badge');
  if (na && !bd) { bd = el('span', { class: 'tab-badge' }); tab.append(bd); }
  if (bd) { bd.hidden = !na; bd.textContent = na > 99 ? '99+' : String(na); }
}
/* ---------- Bakåt (som Task buddy): flikar och lager i historiken, popstate stänger det översta ---------- */
let histDepth = 0, navTimer = 0, pendingView = null, ownNav = false;
function syncHistory() {
  if (ownNav) return;
  const d = layerDepth(S);
  if (d > histDepth) { for (let i = histDepth + 1; i <= d; i++) history.pushState({ app: 1, layer: topLayer(S), depth: i }, '', location.hash); histDepth = d; }
  else if (d < histDepth) {
    const k = histDepth - d; histDepth = d; ownNav = true;
    S.navPending = true; clearTimeout(navTimer);
    navTimer = setTimeout(() => { S.navPending = false; }, 400);
    history.go(-k);
  }
}
function closeLayers() { while (closeTop(S)); closeStrayDialogs(); }
function go(v, push = true) {
  if (!Object.hasOwn(VIEWS, v)) v = CONFIG.startView;
  if (push && ownNav) { pendingView = v; return; }
  if (push) histDepth = Math.min(histDepth, layerDepth(S));
  if (view === 'settings' && v !== 'settings') for (const k of [...setOpen]) setOpen.delete(k);
  view = v;
  if (location.hash !== '#' + v) {
    if (push) history.pushState({ app: 1, depth: histDepth }, '', '#' + v); else history.replaceState({ app: 1, depth: histDepth }, '', '#' + v);
  }
  render();
  scrollTo(0, 0);
}
// Öppna <dialog> är också ett lager (S.dlg): Bakåt stänger rutan, Avbryt/OK går tillbaka ett steg (som Budget buddy).
const closeStrayDialogs = () => { for (const d of document.querySelectorAll('dialog[open]')) if (d.id !== S.dlg) d.close(); };
new MutationObserver((ms) => {
  for (const m of ms) {
    const d = m.target; if (d.tagName !== 'DIALOG' || !d.id) continue;
    if (d.open) S.dlg = d.id;
    else if (S.dlg === d.id) S.dlg = document.querySelector('dialog[open][id]')?.id || null;
  }
  syncHistory();
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
addEventListener('popstate', (e) => {
  S.navPending = false; clearTimeout(navTimer);
  const target = e.state?.depth ?? 0;
  if (ownNav) {
    ownNav = false; histDepth = target;
    if (pendingView) { const v = pendingView; pendingView = null; go(v); } else syncHistory();
    return;
  }
  if (layerDepth(S) > target) {
    while (layerDepth(S) > target && closeTop(S));
    histDepth = layerDepth(S);
    closeStrayDialogs();
    render();
    return;
  }
  histDepth = target;
  const v = location.hash.slice(1);
  if (Object.hasOwn(VIEWS, v) && v !== view) { closeLayers(); go(v, false); }
  else syncHistory();
});
tabbar.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-view]');
  if (!t) return;
  ev.preventDefault();
  closeLayers();
  if (t.dataset.view === 'shop') S.shopId = null;   // Handla visar dagens/senaste lista varje gång fliken väljs
  go(t.dataset.view);
});

/* ---------- Skärmen tänd i Handla (Wake Lock om det finns) ---------- */
let lock = null;
async function wakeLock() {
  const want = view === 'shop' && document.visibilityState === 'visible';
  try {
    if (want && !lock && navigator.wakeLock?.request) { lock = 'wait'; lock = await navigator.wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); }
    else if (!want && lock && lock !== 'wait') { const l = lock; lock = null; await l.release(); }
  } catch { lock = null; }
}

/* ---------- Hjälpare ---------- */
const findItem = (id) => { for (const l of S.state.lists) { const it = l.items.find((x) => x.id === id); if (it) return [l, it]; } return [null, null]; };
const touch = (l) => { if (l) l.u = today(); };
const focusAdd = () => { const i = document.getElementById('add-q'); if (i) { i.focus(); } };
function openList(id) {
  const l = S.state.lists.find((x) => x.id === id); if (!l) return;
  S.open = id; S.q = ''; S.ledit = false;
  if (!l.x && S.state.last !== id) { S.state.last = id; persist(); }
  render(); scrollTo(0, 0);
}
// Lägg till i öppna listan. hit = vald sökträff (namn, kategori, ref) eller null = det man skrivit.
function addEntry(entry, hit) {
  const l = cur(); if (!l || !entry.name) return;
  const found = hit || lookup(S.state, entry.name);
  if (!found) {   // okänd vara: fråga kategori en gång, med en gissning förvald
    S.ask = { entry, cat: guessCat(S.state, entry.name, storeOf(S.state, l)?.type || 'food') };
    render(); return;
  }
  const r = addItem(l, { ...entry, name: found.name, cat: found.cat, ref: found.ref });
  if (!r) { snackbar(`Högst ${LIM.items} varor per lista`, null, null, 3000); return; }
  touch(l); S.q = ''; persist();
  // Tangentbordet ska stå kvar: rita bara om varorna och förslagen när fältet och varulistan redan finns.
  const inp = document.getElementById('add-q');
  if (inp && document.getElementById('items') && !S.ask) {
    inp.value = ''; document.getElementById('add-res')?.replaceChildren();
    document.getElementById('sugg')?.replaceChildren(...[suggBox()].filter(Boolean));
    for (const b of app.querySelectorAll('[data-act="lshare"], [data-act="tplsave"]')) b.disabled = false;
    clearTimeout(tickTimer); refreshItems(); inp.focus();
    app.querySelector(`.item-li[data-id="${r.item.id}"]`)?.classList.add('added');
  } else { render(); focusAdd(); }
  if (r.merged) snackbar(`${itemName(r.item)}: antal ${r.item.n}${r.item.unit ? ' ' + r.item.unit : ''}`, null, null, 2500);
}
// Bocka av utan att rita om hela vyn: raden markeras direkt (animation), sedan ritas bara varulistan om (#items).
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let tickTimer = 0;
function refreshItems() {
  const box = document.getElementById('items'), l = box && S.state.lists.find((x) => x.id === box.dataset.list);
  if (!l || (view === 'shop' && (!left(l) || document.querySelector('.shop-done')))) { render(); return; }
  const fid = document.activeElement?.closest?.('#items [data-id]')?.dataset.id, fact = document.activeElement?.dataset?.act;
  box.replaceChildren(...[itemGroups(l, box.dataset.big === '1', box.dataset.act)].flat(Infinity).filter(Boolean));
  if (fid) box.querySelector(`[data-act="${fact}"][data-id="${fid}"]`)?.focus({ preventScroll: true });   // tangentbord/skärmläsare tappar inte platsen
  for (const e of document.querySelectorAll('.left-n')) e.textContent = self.I18N.tr(`${left(l)} av ${l.items.length} kvar`);
  for (const e of document.querySelectorAll('progress.shop-progress')) e.value = l.items.length - left(l);
  updateBadge();
}
function toggle(id) {
  const [l, it] = findItem(id); if (!it || l.x) return;
  const name = itemName(it), before = JSON.stringify(S.state), was = !!it.done;
  if (was) delete it.done; else it.done = 1;
  touch(l); persist();
  const li = app.querySelector(`.item-li[data-id="${id}"]`);
  if (li) { li.classList.toggle('done', !was); li.classList.add('ticked'); const b = li.querySelector('.item-row'); b?.setAttribute('aria-pressed', String(!was)); const x = li.querySelector('.item-box'); if (x) x.textContent = was ? '' : '✓'; }
  clearTimeout(tickTimer);
  tickTimer = setTimeout(refreshItems, li && !reduced() ? CONFIG.tickMs : 0);
  if (!was) snackbar(`${name} avbockad`, 'Ångra', undoTo(before));
}
async function share(text, title) {
  S.lastShare = text;
  try { if (navigator.share) { await navigator.share({ title, text }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); snackbar('Listan är kopierad – klistra in den i ett meddelande', null, null, 3000); }
  catch { snackbar('Kunde inte dela eller kopiera listan', null, null, 3000); }
}
const listName = (l) => l.name;

/* ---------- Klick: en hanterare, data-act på elementet ---------- */
let longFired = false;
app.addEventListener('click', async (ev) => {
  const t = ev.target.closest('[data-act]');
  if (!t || (S.navPending && ev.isTrusted)) return;
  if (longFired) { longFired = false; ev.preventDefault(); return; }
  const { act, id } = t.dataset, l = cur();
  switch (act) {
    case 'reload': location.reload(); return;
    // Listor och Ny lista
    case 'nlopen':
      if (!roomFor(S.state)) { snackbar(`Högst ${LIM.active} aktiva listor – markera några som klara först.`, null, null, 4000); return; }
      S.newList = { name: '', store: '', dateMode: 'none', date: '' }; render(); scrollTo(0, 0); return;
    case 'nlclose': S.newList = null; break;
    case 'nlquick': case 'nltpl': {   // tomläget: skapa en lista direkt (snabbstart eller mall)
      const tp = act === 'nltpl' ? S.state.tpls.find((x) => x.id === id) : null, q = QUICK.find((x) => x[1] === id);
      if (!tp && !q) return;
      // Snabbstart utan butik av typen (2026-11-28): skapa butiken (t.ex. Apotek 💊), så listan får rätt ikon och gångordning.
      const st = q ? (S.state.stores.find((x) => x.type === id) || newStore(S.state, self.I18N.tr(q[0]), id)) : null;
      const nl = newList(S.state, { name: tp ? tp.name : self.I18N.tr(q[0]), store: st?.id }, today()); if (!nl) return;
      if (tp) applyTemplate(nl, tp);
      S.state.last = nl.id; persist(); openList(nl.id); focusAdd(); return;
    }
    case 'nlstore': if (!S.newList) return; S.newList.store = id; S.newList.newStore = null; break;
    case 'nlnewstore': if (!S.newList) return; S.newList.store = ''; S.newList.newStore = { name: '', type: 'food' }; render(); document.getElementById('nl-store')?.focus(); return;
    case 'nldate': if (!S.newList) return; S.newList.dateMode = id; break;
    case 'nlcreate': {
      const n = S.newList; if (!n) return;
      let store = n.store;
      if (n.newStore) {
        const nm = cleanText(document.getElementById('nl-store')?.value, STORE_CHARS);
        if (!nm) { errText('nl-error', 'Skriv butikens namn.'); document.getElementById('nl-store')?.focus(); return; }
        const s = newStore(S.state, nm, document.getElementById('nl-type')?.value);
        if (!s) { errText('nl-error', `Högst ${LIM.stores} butiker.`); return; }
        store = s.id;
      }
      const t0 = today(), date = { today: t0, tomorrow: addDays(t0, 1), sat: nextSaturday(t0), own: n.date }[n.dateMode] || '';
      if (n.dateMode === 'own' && !validDate(date)) { errText('nl-error', 'Välj ett datum.'); return; }
      const nl = newList(S.state, { name: document.getElementById('nl-name')?.value ?? n.name, store, date }, t0);
      if (!nl) return;
      S.newList = null; S.open = nl.id; S.state.last = nl.id; persist(); render(); scrollTo(0, 0); focusAdd(); return;
    }
    case 'lopen': openList(id); return;
    // Markera listor i Listor (2026-11-28)
    case 'lselopen': S.lsel = []; break;
    case 'lselclose': S.lsel = null; break;
    case 'lmark': if (!S.lsel) return; S.lsel = S.lsel.includes(id) ? S.lsel.filter((x) => x !== id) : [...S.lsel, id]; break;
    case 'lselall': { if (!S.lsel) return; const all = activeLists(S.state).map((x) => x.id); S.lsel = S.lsel.length === all.length ? [] : all; break; }
    case 'lseldel': case 'lseldone': {
      if (!S.lsel?.length) return;
      const ls = S.state.lists.filter((x) => S.lsel.includes(x.id) && !x.x), n = ls.length, del = act === 'lseldel';
      withUndo(del ? (n === 1 ? '1 lista flyttad till papperskorgen' : `${n} listor flyttade till papperskorgen`) : (n === 1 ? '1 lista flyttad till Historik' : `${n} listor flyttade till Historik`),
        () => { for (const x of ls) { if (del) trashList(S.state, x, today()); else finishList(S.state, x, today()); } S.lsel = null; });
      return;
    }
    case 'lclose': S.open = null; S.q = ''; S.ledit = false; break;
    case 'leditopen': S.ledit = !S.ledit; break;
    case 'selopen': if (!l) return; S.sel = []; S.ledit = false; break;
    case 'selclose': S.sel = null; break;
    case 'isel': if (!S.sel) return; S.sel = S.sel.includes(id) ? S.sel.filter((x) => x !== id) : [...S.sel, id]; break;
    case 'selall': if (!S.sel || !l) return; S.sel = S.sel.length === l.items.length ? [] : l.items.map((x) => x.id); break;
    case 'seldel': {
      if (!l || !S.sel?.length) return; const ids = new Set(S.sel);
      withUndo(`${ids.size} varor togs bort`, () => { l.items = l.items.filter((x) => !ids.has(x.id)); touch(l); S.sel = null; }); return;
    }
    case 'luncheck': if (!l) return; withUndo('Alla varor urbockade', () => { for (const x of l.items) delete x.done; touch(l); }); return;
    case 'lcleardone': {
      if (!l) return; const n = l.items.filter((x) => x.done).length; if (!n) return;
      withUndo(`${n} avbockade varor togs bort`, () => { l.items = l.items.filter((x) => !x.done); touch(l); }); return;
    }
    case 'ldel': {
      if (!l) return;
      withUndo(`${listName(l)} flyttad till papperskorgen`, () => { trashList(S.state, l, today()); S.ledit = false; S.open = null; });
      return;
    }
    // Lägga till
    case 'aadd': { const e = parseEntry(document.getElementById('add-q')?.value || S.q); if (!e.name) { focusAdd(); return; } addEntry(e, null); return; }
    case 'ares': {
      const h = results()[Number(t.dataset.i)]; if (!h) return;
      const e = parseEntry(S.q); addEntry({ ...e, name: h.name }, h); return;
    }
    case 'sugg': {
      const s = suggest()[Number(t.dataset.i)]; if (!s) return;
      addEntry({ name: s.name, n: s.n, unit: s.unit, note: s.note }, { name: s.name, cat: s.cat, ref: s.ref }); return;
    }
    case 'askcat': {
      const a = S.ask; if (!a || !l || !CAT_IDS.includes(id)) return;
      rememberOwn(S.state, a.entry.name, id);
      S.ask = null;
      addEntry(a.entry, { name: a.entry.name, cat: id }); return;
    }
    case 'askclose': S.ask = null; break;
    case 'tplapply': {
      const tp = S.state.tpls.find((x) => x.id === id); if (!tp || !l) return;
      let n = 0; withUndo('', () => { n = applyTemplate(l, tp); touch(l); });
      document.getElementById('snack-text').textContent = self.I18N.tr(`${tp.name}: ${n} varor tillagda`); return;
    }
    // Varor
    case 'itog': case 'stog': toggle(id); return;
    case 'iedit': S.item = id; render(); scrollTo(0, 0); return;
    case 'iclose': S.item = null; break;
    case 'idel': {
      const [li, it] = findItem(S.item); if (!it) return;
      withUndo(`${itemName(it)} togs bort`, () => { li.items = li.items.filter((x) => x !== it); touch(li); S.item = null; }); return;
    }
    // Klar, dela, importera, mall
    case 'lfinish': {
      if (!l) return;
      if (left(l) && l.items.length) { S.finish = true; render(); scrollTo(0, 0); return; }
      withUndo(`${listName(l)} klar – finns i Historik`, () => { finishList(S.state, l, today()); S.open = null; S.ledit = false; }); return;
    }
    case 'fclose': S.finish = false; break;
    case 'fonly': case 'fnew': case 'fmove': {
      if (!l) return;
      const before = JSON.stringify(S.state), rest = l.items.filter((x) => !x.done);
      let to = null;
      if (act === 'fnew') { finishList(S.state, l, today()); to = newList(S.state, { name: l.name, store: l.store }, today()); }
      else if (act === 'fmove') to = activeLists(S.state).find((x) => x.id === id && x !== l);
      if (act !== 'fnew') finishList(S.state, l, today());
      const n = to ? moveItems(l, to, rest) : 0;
      if (to) touch(to);
      S.finish = false; S.open = null; S.ledit = false; persist(); render();
      snackbar(to ? `${listName(l)} klar – ${n} varor flyttade till ${to.name}` : `${listName(l)} klar – finns i Historik`, 'Ångra', undoTo(before));
      return;
    }
    case 'lshare': if (!l) return; share(listText(l, storeOf(S.state, l), (c) => self.I18N.tr(catById(c).name), itemName), l.name); return;
    case 'lqr': {   // QR-kod av listan som text, ritad lokalt som SVG (rutor som <rect>, inga style-attribut)
      if (!l) return;
      const q = qrMatrix(listText(l, storeOf(S.state, l), (c) => self.I18N.tr(catById(c).name), itemName)), box = document.getElementById('qr-box');
      box.replaceChildren();
      errText('qr-text', q ? self.I18N.tr('Skanna med kameran i en annan telefon. Texten kan klistras in under Importera text.') : self.I18N.tr('Listan är för lång för en QR-kod – använd Dela som text.'));
      if (q) {
        const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), b = 4, n = q.size + b * 2;
        svg.setAttribute('viewBox', `0 0 ${n} ${n}`); svg.setAttribute('class', 'qr'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', self.I18N.tr('QR-kod'));
        const bg = document.createElementNS(NS, 'rect'); bg.setAttribute('width', n); bg.setAttribute('height', n); bg.setAttribute('class', 'qr-bg'); svg.append(bg);
        let d = '';
        for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.get(x, y)) d += `M${x + b} ${y + b}h1v1h-1z`;
        const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('class', 'qr-fg'); svg.append(path);
        box.append(svg);
      }
      document.getElementById('qr-dialog').showModal(); return;
    }
    case 'imppaste': {   // Klistra in från urklipp (andra appar); fungerar inte i alla webbläsare – då klistrar man in själv
      try { const t = await navigator.clipboard.readText(); const ta = document.getElementById('imp-text'); if (ta && t) { ta.value = (ta.value ? ta.value + '\n' : '') + t; ta.focus(); } }
      catch { snackbar('Kunde inte läsa urklipp – håll inne i fältet och välj Klistra in', null, null, 3500); }
      return;
    }
    case 'impopen': S.imp = true; render(); document.getElementById('imp-text')?.focus(); return;
    case 'impclose': stopScan(); S.imp = false; break;
    case 'qrscan': startScan(); return;
    case 'qrstop': stopScan(); return;
    case 'impdo': {
      const txt = document.getElementById('imp-text')?.value || ''; if (!l) return;
      const before = JSON.stringify(S.state), n = importLines(S.state, l, txt);
      if (!n) { document.getElementById('imp-text')?.focus(); return; }
      touch(l); S.imp = false; persist(); render();
      snackbar(`${n} varor tillagda`, 'Ångra', undoTo(before)); return;
    }
    case 'tplsave': {
      const tl = (id && S.state.lists.find((x) => x.id === id)) || l;   // från Historik: listan i data-id
      if (!tl) return;
      const before = JSON.stringify(S.state), r = saveTemplate(S.state, tl, tl.name);
      if (!r) { snackbar(`Högst ${LIM.tpls} mallar`, null, null, 3000); return; }
      persist();
      snackbar(r.replaced ? `Mallen ${r.tpl.name} uppdaterad` : `Sparad som mall: ${r.tpl.name}`, 'Ångra', undoTo(before));
      render(); return;
    }
    // Historik och Handla
    case 'hagain': {
      const src = S.state.lists.find((x) => x.id === id); if (!src) return;
      if (!roomFor(S.state)) { snackbar(`Högst ${LIM.active} aktiva listor`, null, null, 3000); return; }
      const nl = copyList(S.state, src, today()); persist();
      closeLayers(); go('lists'); openList(nl.id);
      snackbar(`Ny lista: ${nl.name}`, null, null, 2500); return;
    }
    case 'hmore': S.hlimit = (S.hlimit || 100) + 100; document.getElementById('hist-list')?.replaceChildren(...[historyList()].flat().filter(Boolean)); return;
    case 'shopundo': S.shopShow = S.shopShow === id ? null : id; break;
    case 'shoppick': S.shopId = id; S.state.last = id; persist(); break;
    case 'shopdone': { const sl = S.state.lists.find((x) => x.id === id); if (!sl) return; withUndo(`${listName(sl)} klar – finns i Historik`, () => { finishList(S.state, sl, today()); S.shopId = null; }); return; }
    // Inställningar: butiker
    case 'snew': {
      const inp = document.getElementById('s-new'), nm = cleanText(inp?.value, STORE_CHARS);
      if (!nm) { inp?.focus(); return; }
      if (S.state.stores.some((s) => norm(s.name) === norm(nm))) { snackbar(`${nm} finns redan`, null, null, 3000); inp.select(); return; }
      if (!newStore(S.state, nm, document.getElementById('s-type')?.value)) { snackbar(`Högst ${LIM.stores} butiker`, null, null, 3000); return; }
      persist(); render(); document.getElementById('s-new')?.focus(); return;
    }
    case 'sopen': S.storeEdit = id; render(); scrollTo(0, 0); return;
    case 'sclose': S.storeEdit = null; break;
    case 'sup': case 'sdown': {
      const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return;
      const vis = storeOrder(s).filter((c) => !S.state.hidden.includes(c)), i = vis.indexOf(id), j = i + (act === 'sup' ? -1 : 1);
      if (i < 0 || j < 0 || j >= vis.length) return;
      [vis[i], vis[j]] = [vis[j], vis[i]];
      s.order = [...vis, ...storeOrder(s).filter((c) => S.state.hidden.includes(c))];
      persist(); render(); document.querySelector(`[data-act="${act}"][data-id="${id}"]`)?.focus(); return;
    }
    case 'siconpick': case 'scolor': {
      const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return;
      if (act === 'siconpick') { const v = cleanText(id, 4); if (!v) return; s.icon = v; }
      else if (!id) delete s.color; else if (COLOR_IDS.includes(id)) s.color = id; else return;
      persist(); render(); document.querySelector(`[data-act="${act}"][data-id="${id}"]`)?.focus(); return;
    }
    case 'sreset': { const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return; withUndo('Standardordning', () => { delete s.order; }); return; }
    case 'sdel': {
      const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return;
      withUndo(`${s.name} togs bort`, () => {
        S.state.stores = S.state.stores.filter((x) => x !== s);
        for (const x of [...S.state.lists, ...S.state.trash]) if (x.store === s.id) delete x.store;
        S.storeEdit = null;
      }); return;
    }
    case 'tdel': { const tp = S.state.tpls.find((x) => x.id === id); if (!tp) return; withUndo(`Mallen ${tp.name} togs bort`, () => { S.state.tpls = S.state.tpls.filter((x) => x !== tp); }); return; }
    case 'odel': { const o = S.state.own.find((x) => x.id === id); if (!o) return; withUndo(`${o.name} togs bort`, () => { S.state.own = S.state.own.filter((x) => x !== o); }); return; }
    // Papperskorg
    case 'trashopen': S.trash = true; render(); scrollTo(0, 0); return;
    case 'trashclose': S.trash = false; break;
    case 'trest': {
      const r = restoreList(S.state, id);
      if (!r) { snackbar('Kunde inte återställa – för många aktiva listor', null, null, 3000); return; }
      persist(); snackbar(r.x ? `${r.name} återställd till Historik` : `${r.name} återställd`, null, null, 3000); break;
    }
    case 'tpurge': {
      const x = S.state.trash.find((y) => y.id === id); if (!x) return;
      confirmDelete(`Radera ${x.name}?`, 'Listan raderas för gott och kan inte återställas.', () => { S.state.trash = S.state.trash.filter((y) => y !== x); persist(); render(); });
      return;
    }
    case 'tempty': {
      const n = S.state.trash.length; if (!n) return;
      confirmDelete(`Töm papperskorgen (${n})?`, 'Alla listor i papperskorgen raderas för gott.', () => { S.state.trash = []; persist(); render(); });
      return;
    }
    // Allmänt
    case 'install':
      if (S.installPrompt) { S.installPrompt.prompt(); S.installPrompt.userChoice.finally(() => { S.installPrompt = null; render(); }); }
      return;
    case 'wipe': document.getElementById('confirm-dialog').showModal(); return;
    case 'import': openImport(document.getElementById('import-text').value); return;
    case 'backupsave': saveBackup(); return;
    case 'pwdset': rememberPassword(); return;
    case 'pwdcopy': copyPassword(); return;
    case 'pwdown': ownPassword(); return;
    case 'pwdshow': S.showPwd = !S.showPwd; break;
    default: return;
  }
  render();
});
app.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'add-q') { S.q = t.value; document.getElementById('add-res')?.replaceChildren(...addResults()); return; }
  if (t.id === 'nl-name' && S.newList) { S.newList.name = t.value; return; }
  if (t.id === 'nl-store' && S.newList?.newStore) { S.newList.newStore.name = t.value; errText('nl-error', ''); return; }
  if (t.id === 'h-q') { S.hq = t.value; document.getElementById('hist-list')?.replaceChildren(...[historyList()].flat().filter(Boolean)); return; }
  if (t.id === 'o-q') { S.oq = t.value; const pos = t.selectionStart; render(); const n = document.getElementById('o-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* search */ } } }
});
app.addEventListener('keydown', (ev) => {
  // Pilar mellan sökfältet och träffarna, Escape tömmer fältet.
  if (ev.target.closest?.('#add-q, #add-res') && ['ArrowDown', 'ArrowUp', 'Escape'].includes(ev.key)) {
    const rows = [...app.querySelectorAll('#add-res .res-row')], i = rows.indexOf(ev.target), inp = document.getElementById('add-q');
    if (ev.key === 'Escape') { if (inp.value) { ev.preventDefault(); inp.value = ''; S.q = ''; document.getElementById('add-res').replaceChildren(); inp.focus(); } return; }
    ev.preventDefault();
    const next = ev.key === 'ArrowDown' ? rows[i + 1] : i > 0 ? rows[i - 1] : inp;
    next?.focus(); return;
  }
  if (ev.key !== 'Enter') return;
  const id = ev.target.id;
  if (id === 'add-q') {   // Enter: känd vara som den är, annars bästa träffen, annars fråga kategori. Fältet behåller fokus.
    ev.preventDefault(); S.q = ev.target.value; const e = parseEntry(S.q); if (!e.name) return;
    const top = lookup(S.state, e.name) ? null : results()[0];
    addEntry(top ? { ...e, name: top.name } : e, top || null); return;
  }
  if (id === 's-new') { ev.preventDefault(); app.querySelector('[data-act="snew"]')?.click(); }
  if (id === 'nl-name' || id === 'nl-store') { ev.preventDefault(); app.querySelector('[data-act="nlcreate"]')?.click(); }
});
app.addEventListener('toggle', (ev) => {
  const d = ev.target;
  if (d instanceof HTMLDetailsElement && d.dataset.sec) { if (d.open) setOpen.add(d.dataset.sec); else setOpen.delete(d.dataset.sec); }
}, true);
// Fält sparas när de ändras (lämnar fältet). Ogiltigt → det gamla värdet tillbaka.
app.addEventListener('change', (ev) => {
  const t = ev.target, l = cur(), [il, it] = S.item ? findItem(S.item) : [null, null];
  switch (t.dataset.act || t.id) {
    case 'importfile': readBackup(t); return;
    case 'nl-date': if (S.newList) S.newList.date = t.value; errText('nl-error', ''); return;
    case 'nl-type': if (S.newList?.newStore && TYPE_IDS.includes(t.value)) S.newList.newStore.type = t.value; return;
    case 'lname': { if (!l) return; const v = cleanText(t.value, NAME_CHARS); if (v) { l.name = v; touch(l); persist(); } else t.value = l.name; return; }
    case 'lstore': { if (!l) return; if (S.state.stores.some((s) => s.id === t.value)) l.store = t.value; else delete l.store; touch(l); persist(); render(); return; }
    case 'ldate': { if (!l) return; if (validDate(t.value)) l.date = t.value; else delete l.date; touch(l); persist(); render(); return; }
    case 'iname': { if (!it) return; const v = cleanText(t.value, NAME_CHARS); if (v && v !== itemName(it)) { it.name = v; delete it.ref; touch(il); persist(); } else if (!v) t.value = itemName(it); return; }   // engelskt katalognamn räknas inte som ändring
    case 'iqty': {
      if (!it) return; const raw = String(t.value).replace(/\s/g, ''), n = Number(raw.replace(',', '.'));
      if (!raw) { delete it.n; delete it.unit; } else if (!(n > 0)) { t.value = it.n ? String(it.n).replace('.', ',') : ''; return; }   // skräp → gamla värdet
      else it.n = Math.min(100000, Math.round(n * 1000) / 1000);
      t.value = it.n ? String(it.n).replace('.', ',') : ''; touch(il); persist(); return;
    }
    case 'iunit': { if (!it || !UNITS.includes(t.value)) return; if (t.value === 'st') delete it.unit; else { it.unit = t.value; it.n ||= 1; } touch(il); persist(); render(); return; }
    case 'iprice': {   // 2026-12-08: pris för raden; ogiltigt → gamla värdet
      if (!it) return; const v = parsePrice(t.value);
      if (v === undefined) { t.value = it.p ? priceText(it.p).replace(' kr', '') : ''; return; }
      if (v === null) delete it.p; else it.p = v;
      t.value = it.p ? priceText(it.p).replace(' kr', '') : ''; touch(il); persist(); return;
    }
    case 'inote': { if (!it) return; const v = cleanText(t.value, NOTE_CHARS); if (v) it.note = v; else delete it.note; touch(il); persist(); return; }
    case 'icat': { if (!it || !CAT_IDS.includes(t.value)) return; it.cat = t.value; rememberOwn(S.state, it.name, t.value); touch(il); persist(); return; }
    case 'imove': {
      if (!it || !t.value) return;
      const before = JSON.stringify(S.state);
      const to = t.value === '+' ? newList(S.state, { name: 'Inköpslista' }, today()) : activeLists(S.state).find((x) => x.id === t.value);
      if (!to) { t.value = ''; return; }
      moveItems(il, to, [it]); touch(il); touch(to); S.item = null; persist(); render();
      snackbar(`${itemName(it)} flyttad till ${to.name}`, 'Ångra', undoTo(before)); return;
    }
    case 'selmove': {
      if (!l || !S.sel?.length || !t.value) return;
      const before = JSON.stringify(S.state), ids = new Set(S.sel);
      const to = t.value === '+' ? newList(S.state, { name: 'Inköpslista', store: l.store }, today()) : activeLists(S.state).find((x) => x.id === t.value);
      if (!to) { t.value = ''; snackbar(`Högst ${LIM.active} aktiva listor`, null, null, 3000); return; }
      const n = moveItems(l, to, l.items.filter((x) => ids.has(x.id)));
      touch(l); touch(to); S.sel = null; persist(); render();
      snackbar(`${n} varor flyttade till ${to.name}`, 'Ångra', undoTo(before)); return;
    }
    case 'sname': case 'stype': case 'sicon': {
      const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return;
      if (t.dataset.act === 'sname') { const v = cleanText(t.value, STORE_CHARS); if (v) s.name = v; else t.value = s.name; }
      if (t.dataset.act === 'stype' && TYPE_IDS.includes(t.value)) { s.type = t.value; if (Object.values(TYPES).some((x) => x.icon === s.icon)) s.icon = TYPES[t.value].icon; }
      if (t.dataset.act === 'sicon') { s.icon = cleanText(t.value, 4) || TYPES[s.type].icon; }
      persist(); render(); return;
    }
    case 'chide': { const c = t.dataset.id; if (!CAT_IDS.includes(c)) return; S.state.hidden = t.checked ? S.state.hidden.filter((x) => x !== c) : [...new Set([...S.state.hidden, c])]; persist(); render(); return; }
    case 'tname': {
      const tp = S.state.tpls.find((x) => x.id === t.dataset.id), v = cleanText(t.value, NAME_CHARS);
      if (tp && v && S.state.tpls.some((x) => x !== tp && norm(x.name) === norm(v))) { snackbar(`${v} finns redan`, null, null, 3000); t.value = tp.name; return; }
      if (tp && v) { tp.name = v; persist(); } else if (tp) t.value = tp.name; return;
    }
    case 'oname': {
      const o = S.state.own.find((x) => x.id === t.dataset.id), v = cleanText(t.value, NAME_CHARS);
      if (o && v && !S.state.own.some((x) => x !== o && norm(x.name) === norm(v))) { o.name = v; persist(); } else if (o) t.value = o.name; return;
    }
    case 'ocat': { const o = S.state.own.find((x) => x.id === t.dataset.id); if (o && CAT_IDS.includes(t.value)) { o.cat = t.value; persist(); } return; }
    case 'trashdays': { const v = Number(t.value); if (TRASH_DAYS.includes(v)) { S.state.trashDays = v; purgeTrash(S.state, today()); persist(); render(); } return; }
    case 'lang': self.I18N.setLang(t.value); return;
    case 'bkremind': if (['week', 'month', 'off'].includes(t.value)) { S.state.backup.remind = t.value; S.state.backup.asked = null; persist(); } return;
    default:
  }
});

/* ---------- Svep åt vänster = ta bort, håll inne = ändra (varor i listan) ---------- */
(() => {
  let t0 = null, timer = 0;
  app.addEventListener('touchstart', (e) => {
    const li = e.target.closest('.list-view .item-li'); clearTimeout(timer); longFired = false;
    if (!li || S.sel || e.touches.length !== 1) { t0 = null; return; }
    const p = e.touches[0]; t0 = { x: p.clientX, y: p.clientY, li };
    timer = setTimeout(() => { if (t0) { longFired = true; S.item = li.dataset.id; t0 = null; render(); scrollTo(0, 0); } }, CONFIG.longPressMs);
  }, { passive: true });
  app.addEventListener('touchmove', (e) => {
    if (!t0) return; const p = e.touches[0], dx = p.clientX - t0.x;
    if (Math.abs(dx) > 10 || Math.abs(p.clientY - t0.y) > 10) clearTimeout(timer);
    if (dx < 0 && Math.abs(dx) > Math.abs(p.clientY - t0.y)) t0.li.style.setProperty('--dx', dx + 'px');
  }, { passive: true });
  app.addEventListener('touchend', (e) => {
    clearTimeout(timer); if (!t0) return;
    const p = e.changedTouches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y, li = t0.li; t0 = null;
    li.style.removeProperty('--dx');
    if (dx < -CONFIG.swipePx && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      const [l, it] = findItem(li.dataset.id); if (!it) return;
      longFired = true; setTimeout(() => { longFired = false; }, 400);
      withUndo(`${itemName(it)} togs bort`, () => { l.items = l.items.filter((x) => x !== it); touch(l); });
    }
  });
})();

/* ---------- Butik: dra kategorier i gångordningen (pilarna finns kvar som alternativ) ---------- */
(() => {
  let drag = null;
  app.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.drag-h'); if (!h || !S.storeEdit) return;
    const li = h.closest('.order-li'); e.preventDefault();
    drag = { li, list: li.parentElement, id: e.pointerId, y: e.clientY };
    li.classList.add('dragging'); try { h.setPointerCapture(e.pointerId); } catch { /* syntetisk pekare */ }
  });
  app.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const sibs = [...drag.list.children].filter((x) => x !== drag.li);
    const after = sibs.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    if (after) { if (after !== drag.li.nextElementSibling) drag.list.insertBefore(drag.li, after); } else if (drag.list.lastElementChild !== drag.li) drag.list.append(drag.li);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; d.li.classList.remove('dragging');
    const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) return;
    const vis = [...d.list.children].map((x) => x.dataset.id).filter((c) => CAT_IDS.includes(c));
    const old = storeOrder(s).filter((c) => !S.state.hidden.includes(c));
    if (vis.join() === old.join()) { render(); return; }
    s.order = [...vis, ...storeOrder(s).filter((c) => S.state.hidden.includes(c))];
    persist(); render();
  };
  app.addEventListener('pointerup', end); app.addEventListener('pointercancel', end);
})();

/* ---------- Handla: svep sidledes = nästa/föregående lista (som ligorna i Football) ---------- */
function shopStep(dir) {
  const all = activeLists(S.state); if (all.length < 2) return;
  const i = all.findIndex((x) => x.id === S.shopId), next = all[i + dir];
  if (!next) return;
  S.shopId = next.id; S.state.last = next.id; persist(); render();
  document.querySelector('.shop-pick .chip.on')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
}
(() => {
  let t0 = null;
  app.addEventListener('touchstart', (e) => {
    const p = e.touches[0];
    t0 = view === 'shop' && e.touches.length === 1 && !e.target.closest('.shop-pick, input, select, textarea') ? { x: p.clientX, y: p.clientY } : null;
  }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (!t0) return;
    const p = e.changedTouches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y; t0 = null;
    if (Math.abs(dx) >= CONFIG.swipePx && Math.abs(dx) > 1.5 * Math.abs(dy)) shopStep(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

/* ---------- Installera, uppdatera, service worker ---------- */
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installPrompt = e; if (view === 'settings') render(); });
let filePick = false;
app.addEventListener('click', (ev) => { if (ev.target.id === 'import-file') filePick = true; }, true);
// 2026-12-17: utfällt innehåll tonar in bara när användaren själv fäller ut (styles.css, d-in). I nästa bildruta, när den är
// öppen: Chrome startar inte animeringen om klassen sätts medan innehållet är dolt.
document.addEventListener('click', (ev) => {
  const sum = ev.target.closest && ev.target.closest('summary'), d = sum && sum.parentElement;
  if (!(d instanceof HTMLDetailsElement) || d.open) return;
  requestAnimationFrame(() => { if (!d.open) return; d.classList.add('d-in'); setTimeout(() => d.classList.remove('d-in'), 420); });
}, true);
// D66 (2026-12-16): rita om när appen visas igen bara om dagen eller appens sparade data ändrats medan den var dold.
const shownSig = () => { let s = today(); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('sb.')) s += '|' + k + '=' + localStorage.getItem(k); } } catch { return Math.random(); } return s; };
let hiddenSig = null;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { hiddenSig = shownSig(); wakeLock(); return; }
  if (filePick) { filePick = false; return; }
  const same = hiddenSig !== null && hiddenSig === shownSig(); hiddenSig = null;
  if (same) { wakeLock(); setTimeout(maybeAskBackup, 300); return; }
  purgeTrash(S.state, today());   // appen kan ha stått öppen över natten (som Football: uppdatera när den visas igen)
  if (!document.activeElement?.matches?.('input, textarea, select')) render(); else wakeLock();
  setTimeout(maybeAskBackup, 300);
});
addEventListener('error', () => { if (!app.childElementCount) render(); });

purgeTrash(S.state, today());
go((performance.getEntriesByType('navigation')[0]?.type === 'reload') ? location.hash.slice(1) : 'lists', false);   // 2026-12-01: ny start → alltid vänstra fliken; bara omladdning (språkbyte, ny version) behåller fliken
initData({ persist, render, status, snackbar, view: () => view });
setTimeout(maybeAskBackup, 800);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register(window.trustedTypes ? trustedTypes.createPolicy('sw', { createScriptURL: (u) => (u === 'sw.js' ? u : '') }).createScriptURL('sw.js') : 'sw.js', { updateViaCache: 'none' }).catch(() => { /* appen fungerar ändå */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) snackbar('Ny version finns', 'Ladda om', () => location.reload(), 0); });
}

// Svep sidledes på menyn nertill → nästa/föregående flik (samma i alla appar).
(function navSwipe(nav, item, on) {
  if (!nav) return;
  let t0 = null;
  nav.addEventListener('touchstart', (e) => { const t = e.touches[0]; t0 = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  nav.addEventListener('touchend', (e) => {
    if (!t0) return;
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y; t0 = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const items = [...nav.querySelectorAll(item)].filter((x) => !x.hidden && x.offsetParent);
    const next = items[items.findIndex((x) => x.matches(on)) + (dx > 0 ? 1 : -1)];
    if (next) next.click();
  }, { passive: true });
})(document.querySelector('.tabbar'), '.tab', '.on');
