// Shopping buddy – datamodell, validering, sökning, tolkning, förslag och export/import. ES-modul; bara localStorage (nyckel sb.data).
// Se CLAUDE.md och docs/DATA.md. defaults() → validate(raw) (opålitligt → giltigt, kastar aldrig) → load()/save().
// Varukatalogen är ett vanligt skript (data/items.js → self.ITEMS); läses via catalogue() så att testerna kan ladda den själva.
const KEY = 'sb.data';
export const EXPORT_APP = 'shopping-buddy', EXPORT_FORMAT = 1;
export const MAX_IMPORT_CHARS = 3000000;
export const VERSION = 1;
export const LIM = { active: 500, done: 5000, items: 200, own: 2000, tpls: 100, stores: 50, trash: 500, tplItems: 200 };
export const NAME_CHARS = 60, STORE_CHARS = 40, NOTE_CHARS = 80;

/* ---------- Kategorier och butikstyper ---------- */
export const CATS = [
  ['produce', 'Frukt & grönt', '🥦'], ['bread', 'Bröd', '🍞'], ['dairy', 'Mejeri', '🥛'], ['meat', 'Kött & fisk', '🥩'], ['deli', 'Chark', '🌭'],
  ['pantry', 'Skafferi', '🥫'], ['frozen', 'Fryst', '🧊'], ['drinks', 'Dryck', '🧃'], ['snacks', 'Godis & snacks', '🍫'], ['hygiene', 'Hygien', '🪥'],
  ['cleaning', 'Städ & tvätt', '🧽'], ['kids', 'Barn', '🍼'], ['pets', 'Djur', '🐾'], ['clothes', 'Kläder', '👕'], ['shoes', 'Skor', '👟'],
  ['home', 'Hem', '🏠'], ['pharmacy', 'Apotek', '💊'], ['other', 'Övrigt', '📦'],
].map(([id, name, icon]) => ({ id, name, icon }));
export const CAT_IDS = CATS.map((c) => c.id);
export const catById = (id) => CATS.find((c) => c.id === id) || CATS[CATS.length - 1];
export const TYPES = { food: { name: 'Mat', icon: '🛒' }, clothes: { name: 'Kläder', icon: '👖' }, pharmacy: { name: 'Apotek', icon: '💊' }, diy: { name: 'Bygg', icon: '🔨' }, other: { name: 'Övrigt', icon: '🛍️' } };
export const TYPE_IDS = Object.keys(TYPES);
// Butikens egen färg (fast lista; ritas som klass c-<id>, aldrig färg från data) och ikoner att välja bland.
export const COLORS = { green: 'Grön', blue: 'Blå', red: 'Röd', amber: 'Gul', purple: 'Lila', teal: 'Turkos', pink: 'Rosa', brown: 'Brun' };
export const COLOR_IDS = Object.keys(COLORS);
export const STORE_ICONS = ['🛒', '🧺', '🥖', '🥩', '🐟', '🧀', '🍷', '💊', '👕', '👖', '👟', '🔨', '🪴', '🐾', '📚', '🎁', '🏠', '🛍️'];
// Butikstypen styr vilka kategorier som kommer först (sökning och standardordning).
export const TYPE_CATS = {
  food: ['produce', 'bread', 'dairy', 'meat', 'deli', 'pantry', 'frozen', 'drinks', 'snacks', 'hygiene', 'cleaning', 'kids', 'pets'],
  clothes: ['clothes', 'shoes', 'kids'],
  pharmacy: ['pharmacy', 'hygiene', 'kids'],
  diy: ['home', 'cleaning'],
  other: [],
};
export const UNITS = ['st', 'g', 'kg', 'l', 'dl', 'förp'];

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const okId = (v) => typeof v === 'string' && ID_RE.test(v) && !BAD_KEYS.has(v);
export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function cleanText(v, max = 60) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).replace(/[\uD800-\uDBFF]$/, '').trim();   // aldrig en halv emoji
}
const p2 = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
export const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
export function validDate(k) {
  if (typeof k !== 'string' || !DATE_RE.test(k) || k < '2000-01-01' || k > '2100-12-31') return false;
  return dateKey(parseKey(k)) === k;
}
// Nästa lördag (idag om det är lördag).
export const nextSaturday = (today) => addDays(today, (6 - parseKey(today).getDay() + 7) % 7);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const clone = (x) => JSON.parse(JSON.stringify(x));
// Jämförelse: små bokstäver, utan accenter (tandkram hittar tandkräm).
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const catalogue = () => (Array.isArray(globalThis.ITEMS) ? globalThis.ITEMS : []);

export function defaults() {
  return { version: VERSION, stores: [], lists: [], own: [], tpls: [], hidden: [], trash: [], trashDays: 30, backup: { remind: 'month' } };
}
export const TRASH_DAYS = [7, 30, 90, 0];

/* ---------- Validering ---------- */
const okNum = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 100000;
function cleanItem(it, withId = true) {
  if (!isObj(it)) return null;
  const name = cleanText(it.name, NAME_CHARS);
  if (!name || (withId && !okId(it.id))) return null;
  const out = withId ? { id: it.id, name, cat: CAT_IDS.includes(it.cat) ? it.cat : 'other' } : { name, cat: CAT_IDS.includes(it.cat) ? it.cat : 'other' };
  if (okNum(it.n)) out.n = Math.round(it.n * 1000) / 1000;
  if (UNITS.includes(it.unit) && out.n) out.unit = it.unit;
  const note = cleanText(it.note, NOTE_CHARS); if (note) out.note = note;
  if (withId && it.done) out.done = 1;
  if (withId && okId(it.ref) && catalogue().some((x) => x.id === it.ref)) out.ref = it.ref;
  return out;
}
function cleanList(l, stores) {
  if (!isObj(l) || !okId(l.id) || !validDate(l.c)) return null;
  const name = cleanText(l.name, NAME_CHARS);
  if (!name) return null;
  const out = { id: l.id, name, c: l.c, u: validDate(l.u) && l.u >= l.c ? l.u : l.c };
  if (stores.has(l.store)) out.store = l.store;
  if (validDate(l.date)) out.date = l.date;
  if (validDate(l.x)) out.x = l.x;
  const seen = new Set();
  out.items = (Array.isArray(l.items) ? l.items : []).map((x) => cleanItem(x)).filter((x) => x && !seen.has(x.id) && seen.add(x.id)).slice(0, LIM.items);
  return out;
}
function cleanStore(s) {
  if (!isObj(s) || !okId(s.id)) return null;
  const name = cleanText(s.name, STORE_CHARS); if (!name) return null;
  const type = TYPE_IDS.includes(s.type) ? s.type : 'other';
  const out = { id: s.id, name, type, icon: cleanText(s.icon, 4) || TYPES[type].icon };
  if (COLOR_IDS.includes(s.color)) out.color = s.color;
  if (Array.isArray(s.order)) { const o = [...new Set(s.order.filter((c) => CAT_IDS.includes(c)))]; if (o.length) out.order = o; }
  return out;
}
export function validate(raw) {
  const s = defaults();
  if (!isObj(raw)) return s;
  const uniq = (arr, fn, max) => { const seen = new Set(); return (Array.isArray(arr) ? arr : []).map(fn).filter((x) => x && !seen.has(x.id) && seen.add(x.id)).slice(0, max); };
  s.stores = uniq(raw.stores, cleanStore, LIM.stores);
  const stores = new Set(s.stores.map((x) => x.id));
  const lists = uniq(raw.lists, (l) => cleanList(l, stores), Infinity);
  const active = lists.filter((l) => !l.x).slice(0, LIM.active);
  const done = lists.filter((l) => l.x).sort((a, b) => (a.x < b.x ? 1 : a.x > b.x ? -1 : 0)).slice(0, LIM.done);
  s.lists = [...active, ...done];
  const ownSeen = new Set();
  s.own = (Array.isArray(raw.own) ? raw.own : []).map((o) => (isObj(o) && okId(o.id) ? { id: o.id, name: cleanText(o.name, NAME_CHARS), cat: CAT_IDS.includes(o.cat) ? o.cat : 'other' } : null))
    .filter((o) => o && o.name && !ownSeen.has(o.id) && !ownSeen.has('n:' + norm(o.name)) && ownSeen.add(o.id) && ownSeen.add('n:' + norm(o.name))).slice(0, LIM.own);
  s.tpls = uniq(raw.tpls, (t) => {
    if (!isObj(t) || !okId(t.id)) return null;
    const name = cleanText(t.name, NAME_CHARS); if (!name) return null;
    return { id: t.id, name, items: (Array.isArray(t.items) ? t.items : []).map((x) => cleanItem(x, false)).filter(Boolean).slice(0, LIM.tplItems) };
  }, LIM.tpls);
  if (Array.isArray(raw.hidden)) s.hidden = [...new Set(raw.hidden.filter((c) => CAT_IDS.includes(c) && c !== 'other'))];
  const ids = new Set(s.lists.map((l) => l.id));
  s.trash = (Array.isArray(raw.trash) ? raw.trash : []).filter((l) => isObj(l) && validDate(l.del))
    .map((l) => { const x = cleanList(l, stores); if (x) x.del = l.del; return x; }).filter((l) => l && !ids.has(l.id) && ids.add(l.id)).slice(-LIM.trash);
  if (TRASH_DAYS.includes(raw.trashDays)) s.trashDays = raw.trashDays;
  if (okId(raw.last) && s.lists.some((l) => l.id === raw.last && !l.x)) s.last = raw.last;
  if (isObj(raw.backup)) {
    if (['week', 'month', 'off'].includes(raw.backup.remind)) s.backup.remind = raw.backup.remind;
    if (validDate(raw.backup.last)) s.backup.last = raw.backup.last;
    if (validDate(raw.backup.asked)) s.backup.asked = raw.backup.asked;
  }
  return s;
}

/* ---------- Lagring ---------- */
export const BROKEN_KEY = KEY + '.broken';
let failed = false;
export const loadFailed = () => failed;
export function load() {
  let t;
  try { t = localStorage.getItem(KEY); } catch { return defaults(); }
  if (!t) return defaults();
  try { return validate(JSON.parse(t)); } catch {
    failed = true;
    try { localStorage.setItem(BROKEN_KEY, t); } catch { /* ingen plats */ }
    return defaults();
  }
}
export function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
export const STORAGE_QUOTA = 5000000;
export function storageUsed() {
  let n = 0;
  try { for (const k of [KEY, BROKEN_KEY]) { const v = localStorage.getItem(k); if (v) n += k.length + v.length; } } catch { /* blockerad */ }
  return n;
}

/* ---------- Butiker och ordning ---------- */
export const storeOf = (state, l) => (l?.store ? state.stores.find((s) => s.id === l.store) : undefined);
// Butikens gångordning: egen ordning först, sedan typens kategorier, sedan resten i standardordning.
export function storeOrder(store) {
  const first = [...(store?.order || []), ...(TYPE_CATS[store?.type] || [])];
  return [...new Set([...first, ...CAT_IDS])];
}
export function moveCat(store, cat, dir) {
  const o = storeOrder(store), i = o.indexOf(cat), j = i + dir;
  if (i < 0 || j < 0 || j >= o.length) return false;
  [o[i], o[j]] = [o[j], o[i]];
  store.order = o;
  return true;
}
export function newStore(state, name, type) {
  const n = cleanText(name, STORE_CHARS);
  if (!n || state.stores.length >= LIM.stores) return null;
  const same = state.stores.find((s) => norm(s.name) === norm(n));
  if (same) return same;
  const t = TYPE_IDS.includes(type) ? type : 'other';
  const s = { id: uid(), name: n, type: t, icon: TYPES[t].icon };
  state.stores.push(s);
  return s;
}
// Ikon för en lista: butikens, annars en vagn.
export const listIcon = (state, l) => storeOf(state, l)?.icon || '🛒';

/* ---------- Tolka det man skriver: "2 mjölk", "500 g köttfärs", "jeans strl 32" ---------- */
const UNIT_WORDS = { st: 'st', 'st.': 'st', stycken: 'st', g: 'g', gr: 'g', gram: 'g', kg: 'kg', kilo: 'kg', l: 'l', liter: 'l', dl: 'dl', 'förp': 'förp', 'förp.': 'förp', paket: 'förp', pkt: 'förp', pack: 'förp' };
export function parseEntry(text) {
  let t = cleanText(text, 200);
  const out = {};
  let m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:x\s+)?([^\s\d]+\.?)?\s+(.+)$/i.exec(t);
  if (m) {
    const n = Number(m[1].replace(',', '.')), u = m[2] && UNIT_WORDS[m[2].toLowerCase()];
    if (okNum(n)) {
      out.n = n;
      if (u) { if (u !== 'st') out.unit = u; t = m[3]; } else t = ((m[2] || '') + ' ' + m[3]).trim();
    }
  }
  m = /^(.+?)\s*\((.+)\)\s*$/.exec(t) || /^(.+?),\s*(.+)$/.exec(t) || /^(.+?)\s+((?:strl|storlek|stl|size|färg|i)\b.*)$/i.exec(t);
  if (m && m[1].trim()) { t = m[1]; out.note = cleanText(m[2], NOTE_CHARS); if (!out.note) delete out.note; }
  out.name = cleanText(t, NAME_CHARS);
  if (out.name) out.name = out.name[0].toLocaleUpperCase('sv') + out.name.slice(1);
  return out;
}
// Antal som text: "2", "500 g", "1,5 l".
export function qtyText(it) {
  if (!it.n) return '';
  const n = String(it.n).replace('.', ',');
  return it.unit ? `${n} ${it.unit}` : n;
}

/* ---------- Sökning i katalogen och egna varor ---------- */
// Träff: 0 = namnet börjar med texten, 1 = ett ord eller sökord börjar med den, 2 = delord. Egna varor vinner över katalogen vid samma namn.
// Normaliserade namn cachas (katalogen ändras inte), så att sökningen hänger med i varje tangent.
const normCache = new Map();
const normC = (s) => { let v = normCache.get(s); if (v === undefined) { v = [norm(s), norm(s).split(/[\s-]+/)]; if (normCache.size < 20000) normCache.set(s, v); } return v; };
function score(q, names) {
  let best = 9;
  for (const nm of names) {
    if (!nm) continue;
    const [n, words] = normC(nm);
    if (!n) continue;
    if (n.startsWith(q)) return 0;
    if (best > 1 && words.some((w) => w.startsWith(q))) best = 1;
    else if (best > 2 && n.includes(q)) best = 2;
  }
  return best;
}
// Sökning: bästa träff först; det man ofta köpt (senaste klara listorna) lyfts före andra lika bra träffar och en nivå uppåt.
export function search(state, query, type = 'food', max = 8) {
  const q = norm(query);
  if (!q) return [];
  const hidden = new Set(state.hidden), pref = TYPE_CATS[type] || [];
  const own = new Set(state.own.map((o) => norm(o.name)));
  const hits = [];
  for (const o of state.own) { const s = score(q, [o.name]); if (s < 9) hits.push({ name: o.name, cat: o.cat, own: o.id, s }); }
  for (const it of catalogue()) {
    if (hidden.has(it.cat) || own.has(norm(it.sv))) continue;
    const s = score(q, [it.sv, it.en, ...(it.words || [])]);
    if (s < 9) hits.push({ name: it.sv, en: it.en, cat: it.cat, ref: it.id, s });
  }
  const freq = boughtCount(state);
  for (const h of hits) h.times = freq.get(norm(h.name)) || 0;
  const rank = (h) => h.s * 100 + (pref.includes(h.cat) ? 0 : 50) + (h.own ? 0 : 1) - (h.times ? 60 + Math.min(h.times, 10) * 2 : 0);
  return hits.sort((a, b) => rank(a) - rank(b) || b.times - a.times || a.name.length - b.name.length || a.name.localeCompare(b.name, 'sv')).slice(0, max);
}
// Hur många av de senaste 60 klara listorna som har varan (norm(namn) → antal). Cachas tills listorna ändras.
let bcKey = '', bcVal = null;
export function boughtCount(state, last = 60) {
  const done = state.lists.filter((x) => x.x);
  const key = last + ':' + done.length + ':' + done.map((l) => l.id + l.x + l.items.length).join(',');
  if (bcVal && key === bcKey) return bcVal;
  const m = new Map();
  for (const l of done.sort((a, b) => (a.x < b.x ? 1 : -1)).slice(0, last)) {
    for (const n of new Set(l.items.map((x) => norm(x.name)))) m.set(n, (m.get(n) || 0) + 1);
  }
  bcKey = key; bcVal = m;
  return m;
}
// Exakt namn i egna varor eller katalogen (sv eller en) → { name, cat, ref? }; annars null.
export function lookup(state, name) {
  const n = norm(name);
  if (!n) return null;
  const o = state.own.find((x) => norm(x.name) === n);
  if (o) return { name: o.name, cat: o.cat };
  const c = catalogue().find((x) => norm(x.sv) === n || norm(x.en) === n || (x.words || []).some((w) => norm(w) === n));
  return c ? { name: c.sv, cat: c.cat, ref: c.id } : null;
}
// Gissning för en okänd vara: bästa sökträffen på hela namnet eller sista ordet (t.ex. "ekologisk mjölk" → Mejeri), annars Övrigt.
export function guessCat(state, name, type = 'food') {
  const words = norm(name).split(' ');
  for (const q of [words.join(' '), words[words.length - 1], words[0]]) {
    const h = q && q.length >= 3 ? search(state, q, type, 1)[0] : null;
    if (h) return h.cat;
  }
  return TYPE_CATS[type]?.length === 0 || !TYPE_CATS[type] ? 'other' : (type === 'clothes' ? 'clothes' : type === 'pharmacy' ? 'pharmacy' : type === 'diy' ? 'home' : 'other');
}
// Kom ihåg en egen vara (namn + kategori). Finns namnet ändras kategorin.
export function rememberOwn(state, name, cat) {
  const n = cleanText(name, NAME_CHARS); if (!n) return null;
  const c = CAT_IDS.includes(cat) ? cat : 'other';
  const ex = state.own.find((o) => norm(o.name) === norm(n));
  if (ex) { ex.cat = c; return ex; }
  if (catalogue().some((x) => norm(x.sv) === norm(n) && x.cat === c)) return null;   // samma som katalogen: inget att komma ihåg
  if (state.own.length >= LIM.own) state.own.shift();
  const o = { id: uid(), name: n, cat: c };
  state.own.push(o);
  return o;
}

/* ---------- Listor och varor ---------- */
export const activeLists = (state) => state.lists.filter((l) => !l.x);
export const doneLists = (state) => state.lists.filter((l) => l.x).sort((a, b) => (a.x < b.x ? 1 : a.x > b.x ? -1 : (a.u < b.u ? 1 : -1)));
export const roomFor = (state) => activeLists(state).length < LIM.active;
export function newList(state, { name, store, date } = {}, today) {
  if (!roomFor(state)) return null;
  const st = state.stores.find((s) => s.id === store);
  const l = { id: uid(), name: cleanText(name, NAME_CHARS) || st?.name || 'Inköpslista', c: today, u: today, items: [] };
  if (st) l.store = st.id;
  if (validDate(date)) l.date = date;
  state.lists.unshift(l);
  return l;
}
// Lägg till en vara. Finns samma namn redan (ej avbockad) ökas antalet i stället. Returnerar { item, merged } eller null (full lista).
export function addItem(list, entry) {
  const name = cleanText(entry.name, NAME_CHARS); if (!name) return null;
  const ex = list.items.find((x) => norm(x.name) === norm(name));
  if (ex) {
    if (ex.done) { delete ex.done; if (entry.n) { ex.n = entry.n; if (entry.unit) ex.unit = entry.unit; else delete ex.unit; } }
    else if ((ex.unit || '') === (entry.unit || '')) ex.n = Math.round(((ex.n || 1) + (entry.n || 1)) * 1000) / 1000;
    else if (entry.n) { ex.n = entry.n; if (entry.unit) ex.unit = entry.unit; else delete ex.unit; }
    if (entry.note) ex.note = cleanText(entry.note, NOTE_CHARS);
    return { item: ex, merged: true };
  }
  if (list.items.length >= LIM.items) return null;
  const it = cleanItem({ ...entry, name, id: uid(), done: 0 });
  list.items.push(it);
  return { item: it, merged: false };
}
// Varor grupperade per kategori i butikens ordning: [{ cat, items }]. done: true = bara avbockade, false = bara kvar.
export function groups(list, store, done = false) {
  const order = storeOrder(store), by = new Map();
  for (const it of list.items) if (!!it.done === done) { if (!by.has(it.cat)) by.set(it.cat, []); by.get(it.cat).push(it); }
  return order.filter((c) => by.has(c)).map((c) => ({ cat: c, items: by.get(c) }));
}
export const left = (l) => l.items.filter((x) => !x.done).length;
// Listor per datumgrupp: Idag (även passerade), Imorgon, Den här veckan (till söndag), Senare, Utan datum. Tomma grupper tas bort.
export function dateGroups(state, today) {
  const tom = addDays(today, 1), sunday = addDays(today, (7 - parseKey(today).getDay()) % 7);
  const g = [['today', 'Idag'], ['tomorrow', 'Imorgon'], ['week', 'Den här veckan'], ['later', 'Senare'], ['none', 'Utan datum']].map(([id, name]) => ({ id, name, lists: [] }));
  const pick = (d) => (!d ? 4 : d <= today ? 0 : d === tom ? 1 : d <= sunday ? 2 : 3);
  for (const l of activeLists(state)) g[pick(l.date)].lists.push(l);
  for (const x of g) x.lists.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.u < b.u ? 1 : a.u > b.u ? -1 : 0));
  return g.filter((x) => x.lists.length);
}
// Handla: listan med dagens datum, annars den senast öppnade, annars den första aktiva.
export function shopList(state, today) {
  const a = activeLists(state);
  return a.find((l) => l.date === today) || a.find((l) => l.id === state.last) || dateGroups(state, today)[0]?.lists[0] || null;
}
export function finishList(state, list, today) { list.x = today; list.u = today; if (state.last === list.id) delete state.last; }
// Ej avbockade varor flyttas till en annan (eller ny) lista – från den klara listan tas de bort.
export function moveItems(from, to, items) {
  let n = 0;
  for (const it of items) { const r = addItem(to, { name: it.name, cat: it.cat, n: it.n, unit: it.unit, note: it.note, ref: it.ref }); if (r) { from.items = from.items.filter((x) => x !== it); n++; } }
  return n;
}
// Handla igen: en ny lista med samma butik och samma varor, inget avbockat.
export function copyList(state, list, today) {
  const l = newList(state, { name: list.name, store: list.store }, today);
  if (!l) return null;
  for (const it of list.items) addItem(l, { name: it.name, cat: it.cat, n: it.n, unit: it.unit, note: it.note, ref: it.ref });
  return l;
}
export function trashList(state, list, today) {
  const i = state.lists.indexOf(list); if (i < 0) return false;
  state.lists.splice(i, 1); state.trash.push({ ...list, del: today });
  if (state.trash.length > LIM.trash) state.trash.shift();
  if (state.last === list.id) delete state.last;
  return true;
}
export function restoreList(state, id) {
  const i = state.trash.findIndex((l) => l.id === id);
  if (i < 0 || (!state.trash[i].x && !roomFor(state))) return null;
  const [l] = state.trash.splice(i, 1); delete l.del; state.lists.unshift(l); return l;
}
export const purgeDate = (state, l) => (state.trashDays ? addDays(l.del, state.trashDays) : '');
export function purgeTrash(state, today) {
  const n = state.trash.length;
  if (state.trashDays) state.trash = state.trash.filter((l) => purgeDate(state, l) > today);
  return n - state.trash.length;
}

/* ---------- Mallar ---------- */
export function saveTemplate(state, list, name) {
  const nm = cleanText(name, NAME_CHARS) || list.name;
  const items = list.items.map((x) => cleanItem(x, false)).filter(Boolean);
  if (!items.length) return null;
  const i = state.tpls.findIndex((t) => norm(t.name) === norm(nm));
  if (i >= 0) { state.tpls[i].items = items; return { tpl: state.tpls[i], replaced: true }; }
  if (state.tpls.length >= LIM.tpls) return null;
  const t = { id: uid(), name: nm, items };
  state.tpls.push(t); state.tpls.sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  return { tpl: t, replaced: false };
}
export function applyTemplate(list, tpl) { let n = 0; for (const it of tpl.items) if (addItem(list, it)) n++; return n; }

/* ---------- Smarta förslag (lokalt) ---------- */
// Köp = avbockade varor i klara listor. Nyckel = normaliserat namn.
const bought = (l) => l.items.filter((x) => x.done);
// Butikens vanliga: i minst 3 av de 6 senaste klara listorna i samma butik.
export function usualItems(state, list) {
  if (!list.store) return [];
  const last = doneLists(state).filter((l) => l.store === list.store && l.id !== list.id).slice(0, 6);
  const count = new Map();
  for (const l of last) for (const k of new Set(bought(l).map((x) => norm(x.name)))) count.set(k, (count.get(k) || 0) + 1);
  const seen = new Set(), out = [];
  for (const l of last) for (const it of bought(l)) {
    const k = norm(it.name), c = count.get(k);
    if (c >= 3 && !seen.has(k)) { seen.add(k); out.push({ name: it.name, cat: it.cat, ref: it.ref, kind: 'usual', times: c, of: last.length }); }
  }
  return out.sort((a, b) => b.times - a.times);
}
// Takt: köpt minst 3 gånger (olika dagar) → snittintervall; har det gått längre än så sedan sist föreslås varan.
// Bara listor av samma butikstyp (ingen mjölk på klädlistan).
export function paceItems(state, list, today) {
  const type = storeOf(state, list)?.type;
  const days = new Map();
  for (const l of doneLists(state)) {
    if (type && storeOf(state, l)?.type && storeOf(state, l).type !== type) continue;
    for (const it of bought(l)) { const k = norm(it.name); if (!days.has(k)) days.set(k, { it, d: new Set() }); days.get(k).d.add(l.x); }
  }
  const out = [];
  for (const { it, d } of days.values()) {
    if (d.size < 3) continue;
    const ds = [...d].sort(), avg = daysBetween(ds[0], ds[ds.length - 1]) / (ds.length - 1), since = daysBetween(ds[ds.length - 1], today);
    if (avg >= 1 && since > avg) out.push({ name: it.name, cat: it.cat, ref: it.ref, kind: 'pace', every: Math.round(avg), since, late: since - avg });
  }
  return out.sort((a, b) => b.late - a.late);
}
// Glömt sist: stod på förra klara listan (samma butik, eller senaste om listan saknar butik) men bockades inte av.
export function forgottenItems(state, list) {
  const prev = doneLists(state).find((l) => l.id !== list.id && (list.store ? l.store === list.store : true));
  return prev ? prev.items.filter((x) => !x.done).map((x) => ({ name: x.name, cat: x.cat, ref: x.ref, n: x.n, unit: x.unit, note: x.note, kind: 'forgot' })) : [];
}
// Färdiga startmallar (katalogvaror, svenska namn). Läggs till som vanliga varor; finns i alla språk via katalogen.
export const STARTERS = [
  { id: 'basic', name: 'Basvaror', icon: '🥛', items: ['Mjölk', 'Bröd', 'Smör', 'Ägg', 'Ost', 'Bananer', 'Kaffe'] },
  { id: 'taco', name: 'Tacokväll', icon: '🌮', items: ['Tortillabröd', 'Köttfärs', 'Tacokrydda', 'Tacosås', 'Gurka', 'Tomater', 'Riven ost', 'Gräddfil'] },
  { id: 'pasta', name: 'Pastamiddag', icon: '🍝', items: ['Pasta', 'Krossade tomater', 'Lök', 'Vitlök', 'Köttfärs', 'Parmesan'] },
  { id: 'breakfast', name: 'Frukost', icon: '🥣', items: ['Havregryn', 'Mjölk', 'Yoghurt', 'Bröd', 'Juice', 'Ägg'] },
  { id: 'clean', name: 'Städ och tvätt', icon: '🧽', items: ['Diskmedel', 'Tvättmedel', 'Toalettpapper', 'Hushållspapper', 'Soppåsar'] },
  { id: 'care', name: 'Hygien och apotek', icon: '🪥', items: ['Tandkräm', 'Tandborste', 'Schampo', 'Deodorant', 'Plåster', 'Värktabletter'] },
];
export function applyStarter(state, list, id) {
  const st = STARTERS.find((x) => x.id === id); if (!st) return 0;
  let n = 0;
  for (const name of st.items) { const f = lookup(state, name) || { name, cat: 'other' }; if (list.items.some((x) => !x.done && norm(x.name) === norm(f.name))) continue; if (addItem(list, { name: f.name, cat: f.cat, ref: f.ref })) n++; }
  return n;
}
export function suggestions(state, list, today, max = 8) {
  const on = new Set(list.items.filter((x) => !x.done).map((x) => norm(x.name))), hidden = new Set(state.hidden), out = [];
  for (const s of [...forgottenItems(state, list), ...usualItems(state, list), ...paceItems(state, list, today)]) {
    const k = norm(s.name);
    if (on.has(k) || hidden.has(s.cat)) continue;
    on.add(k); out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

/* ---------- Statistik (Historik) ---------- */
// Mest köpta varor (avbockade på klara listor), antal klara listor per butik och per månad (de senaste `months` månaderna).
export function historyStats(state, today, months = 6) {
  const done = state.lists.filter((l) => l.x), items = new Map(), stores = new Map(), per = new Map();
  for (const l of done) {
    for (const it of bought(l)) { const k = norm(it.name), e = items.get(k) || { name: it.name, ref: it.ref, cat: it.cat, n: 0 }; e.n++; items.set(k, e); }
    const sid = l.store || ''; stores.set(sid, (stores.get(sid) || 0) + 1);
    const m = l.x.slice(0, 7); per.set(m, (per.get(m) || 0) + 1);
  }
  const ms = []; let [y, mo] = today.slice(0, 7).split('-').map(Number);
  for (let i = 0; i < months; i++) { ms.unshift({ key: `${y}-${String(mo).padStart(2, '0')}`, n: 0 }); if (--mo === 0) { mo = 12; y--; } }
  for (const m of ms) m.n = per.get(m.key) || 0;
  return {
    lists: done.length,
    top: [...items.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'sv')).slice(0, 10),
    stores: [...stores].map(([id, n]) => ({ store: state.stores.find((s) => s.id === id) || null, n })).sort((a, b) => b.n - a.n),
    months: ms,
  };
}

/* ---------- Dela som text / importera text ---------- */
// Rad: "- 2 Mjölk", "✓ 500 g Köttfärs", "- Jeans (strl 32)". Rubriker utan "- "/"✓ " hoppas över vid import.
export const itemLine = (it, name = it.name) => `${it.done ? '✓' : '☐'} ${qtyText(it) ? qtyText(it) + ' ' : ''}${name}${it.note ? ` (${it.note})` : ''}`;
export function listText(list, store, catName = (c) => catById(c).name, itemName = (it) => it.name) {
  const n = list.items.length, k = list.items.filter((x) => !x.done).length;
  const out = [`${store?.icon || '🛒'} ${list.name}${store && store.name !== list.name ? ` – ${store.name}` : ''}`, `${n - k}/${n} ✓`];
  for (const g of [...groups(list, store, false), ...groups(list, store, true)]) {
    out.push('', `${catById(g.cat).icon} ${catName(g.cat)}`);
    for (const it of g.items) out.push(itemLine(it, itemName(it)));
  }
  return out.join('\n');
}
// Text → [{ name, n?, unit?, note?, done? }]. Har texten rader med "- ", "• ", "* ", "✓ " eller "[x] " räknas bara de som varor.
export function parseLines(text) {
  let lines = String(text || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 400);
  // En enda rad med komman eller semikolon (t.ex. från ett sms): "mjölk, bröd, 6 ägg" → en vara per del.
  if (lines.length === 1 && /[,;]/.test(lines[0]) && !/\(/.test(lines[0])) lines = lines[0].split(/\s*[,;]\s*/).filter(Boolean);
  // "Mjölk x2" / "2x mjölk" / "2 × mjölk" → "2 mjölk"
  lines = lines.map((x) => x.replace(/^(.*\S)\s+[x×](\d{1,3})$/i, (m0, a, b) => { const mk = /^(?:[-•*–·▪◦☐□▢☑✅✓✔]|\[[ xX]\])\s*/u.exec(a)?.[0] || ''; return mk + b + ' ' + a.slice(mk.length); })
    .replace(/^((?:[-•*–·▪◦☐□▢☑✅✓✔]|\[[ xX]\])?\s*)(\d{1,3})\s*[x×]\s+/iu, '$1$2 '));
  const mark = /^(?:[-•*–·▪◦☐□▢☑✅]|✓|✔|\[[ xX]\]|\d{1,3}[.)](?=\s))\s*/u;   // punkter, kryssrutor och 1. 2) från anteckningsappar
  const marked = lines.some((x) => mark.test(x));
  const out = [];
  for (const line of lines) {
    if (marked && !mark.test(line)) continue;
    const done = /^(?:✓|✔|☑|✅|\[[xX]\])/u.test(line);
    const e = parseEntry(line.replace(mark, ''));
    if (!e.name) continue;
    if (done) e.done = 1;
    out.push(e);
  }
  return out;
}
// Lägg in rader i en lista: kategori från egna varor/katalogen, annars gissning. Returnerar antal tillagda.
export function importLines(state, list, text) {
  const type = storeOf(state, list)?.type || 'food';
  let n = 0;
  for (const e of parseLines(text)) {
    const hit = lookup(state, e.name);
    const r = addItem(list, { ...e, name: hit?.name || e.name, cat: hit?.cat || guessCat(state, e.name, type), ref: hit?.ref });
    if (r) { if (e.done) r.item.done = 1; n++; }
  }
  return n;
}

/* ---------- Export / import (U5, STANDARD 5) ---------- */
export function importText(text) {
  if (typeof text !== 'string' || !text.trim()) return { error: 'Klistra in en exporterad text först.' };
  if (text.length > MAX_IMPORT_CHARS) return { error: 'Texten är för lång (max 3 MB).' };
  let env;
  try { env = JSON.parse(text.replace(/^﻿/, '')); } catch { return { error: 'Texten är inte en giltig export (trasig JSON). Kopiera hela texten igen.' }; }
  if (!isObj(env) || env.app !== EXPORT_APP) return { error: 'Texten kommer inte från Shopping buddy.' };
  if (env.format !== EXPORT_FORMAT) return { error: 'Okänt exportformat – uppdatera appen och försök igen.' };
  if (!isObj(env.data)) return { error: 'Exporten saknar data.' };
  const data = validate(env.data);
  const raw = Array.isArray(env.data.lists) ? env.data.lists.length : 0;
  return { data, lists: data.lists.length, skipped: Math.max(0, raw - data.lists.length),
    exported: typeof env.exported === 'string' && DATE_RE.test(env.exported) ? env.exported : '' };
}
export const EXPORT_README = 'Backup från Shopping buddy. Ändra bara inom "data". Fältbeskrivningar i "schema", ett minimalt giltigt exempel i "example". Ogiltiga delar hoppas över vid import, inget kraschar. Datum: ÅÅÅÅ-MM-DD. id: A–Z a–z 0–9 _ -, högst 40 tecken.';
export const EXPORT_SCHEMA = {
  version: `tal, ${VERSION}`,
  stores: `butiker: lista { id, name ≤ ${STORE_CHARS}, type: ${TYPE_IDS.join(' | ')}, icon ≤ 4 tecken, color?: ${COLOR_IDS.join(' | ')}, order?: [kategori-id] (gångordning) }, ≤ ${LIM.stores}`,
  lists: `inköpslistor: lista { id, name ≤ ${NAME_CHARS}, store?: butik-id, date?: datum, c: skapad, u: ändrad, x?: klar datum (= i Historik), items: [{ id, name ≤ ${NAME_CHARS}, cat: kategori-id, n?: antal > 0, unit?: ${UNITS.join(' | ')}, note? ≤ ${NOTE_CHARS}, done?: 1, ref?: katalog-id }] (≤ ${LIM.items}) }, ≤ ${LIM.active} aktiva och ${LIM.done} klara (äldst rensas)`,
  own: `egna varor: lista { id, name ≤ ${NAME_CHARS}, cat: kategori-id }, ≤ ${LIM.own}`,
  tpls: `mallar: lista { id, name ≤ ${NAME_CHARS}, items: [{ name, cat, n?, unit?, note? }] }, ≤ ${LIM.tpls}`,
  hidden: `dolda kategorier: [kategori-id]. Kategori-id: ${CAT_IDS.join(' | ')}`,
  trash: `papperskorg: borttagna listor, samma form som lists plus del: borttagen datum, ≤ ${LIM.trash}`,
  trashDays: `dagar i papperskorgen: ${TRASH_DAYS.join(' | ')} (0 = aldrig, standard 30)`,
  last: 'valfritt: id för senast öppnade aktiva lista (fliken Handla)',
  backup: '{ remind: "week" | "month" | "off", last?: datum, asked?: datum }',
};
export const EXPORT_EXAMPLE = {
  version: VERSION,
  stores: [{ id: 's1', name: 'Coop', type: 'food', icon: '🛒', color: 'green', order: ['bread', 'produce'] }],
  lists: [{ id: 'l1', name: 'Coop', store: 's1', date: '2026-11-29', c: '2026-11-28', u: '2026-11-28', items: [{ id: 'i1', name: 'Mjölk', cat: 'dairy', n: 2, ref: 'mjolk' }, { id: 'i2', name: 'Bröd', cat: 'bread', done: 1 }] }],
  own: [{ id: 'o1', name: 'Kardemumma hel', cat: 'pantry' }],
  tpls: [{ id: 't1', name: 'Tacokväll', items: [{ name: 'Tortillabröd', cat: 'bread' }, { name: 'Köttfärs', cat: 'meat', n: 500, unit: 'g' }] }],
  hidden: ['pets'],
  backup: { remind: 'month' },
};
export function exportText(state, today) {
  const J = JSON.stringify;
  return `{\n "app": ${J(EXPORT_APP)},\n "format": ${EXPORT_FORMAT},\n "exported": ${J(today)},\n "appVersion": ${J(globalThis.APP_VERSION ?? null)},\n` +
    ` "readme": ${J(EXPORT_README)},\n "schema": ${J(EXPORT_SCHEMA, null, 1).replace(/\n/g, '\n ')},\n "example": ${J(EXPORT_EXAMPLE)},\n "data": ${J(state)}\n}\n`;
}
