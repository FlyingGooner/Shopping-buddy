// Delat UI-tillstånd och hjälpfunktioner för app.js och views/*.js. Rendering bara via el() (Trusted Types).
import { load, dateKey, parseKey, catById, catalogue } from './store.js';

export const today = () => dateKey(new Date());
// Ett enda föränderligt objekt, så att alla moduler ser ändringar.
export const S = {
  state: load(),
  open: null,        // öppen lista (lager)
  newList: null,     // + Ny lista: { name, store, date, dateMode, newStore? } (lager)
  ledit: false,      // Ändra lista (lager i listan)
  item: null,        // vara som ändras: id (lager)
  ask: null,         // okänd vara: { entry, cat } – fråga kategori (lager)
  finish: false,     // Klar: flytta ej avbockade (lager)
  imp: false,        // Importera text (lager)
  storeEdit: null,   // Inst. → Butiker: butik-id (lager)
  trash: false,      // Inst. → Papperskorg (lager)
  q: '',             // sökfältet i listan
  hq: '',            // Historik: sök på vara
  oq: '',            // Inst. → Egna varor: filter
  installPrompt: null,
};
export const cur = () => S.state.lists.find((l) => l.id === S.open);
export const setOpen = new Set();
export const isEn = () => self.I18N?.lang() === 'en';
export const loc = () => (isEn() ? 'en-GB' : 'sv-SE');
export const shortDate = (k) => parseKey(k).toLocaleDateString('sv-SE', { day: 'numeric', month: 'numeric' });
export const dayDate = (k) => parseKey(k).toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'numeric' });
// Varans namn på valt språk: katalogvaror har engelskt namn, det man skrivit själv visas som det är.
export function itemName(it) {
  if (isEn() && it.ref) { const c = catalogue().find((x) => x.id === it.ref); if (c) return c.en; }
  return it.name;
}
// Färgklass för en butik: egen färg (c-*) om vald, annars butikstypens (t-*).
export const storeClass = (st) => (st?.color ? 'c-' + st.color : 't-' + (st?.type || 'none'));
export const catLabel = (id) => catById(id).name;

/* ---------- DOM (bara textContent + setAttribute – Trusted Types) ---------- */
export function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className = v;
    else if (k === 'value' && (tag === 'input' || tag === 'textarea')) n.value = v;
    else if (/^(on|style$|href$|src$|srcset$|action$|formaction$|xlink:href$)/i.test(k)) throw new Error('el: unsafe attribute ' + k);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
}
