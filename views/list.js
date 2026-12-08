// Vy: en lista (lager ovanpå Listor/Historik). Lägg till med sökning och förslag, varor per kategori i butikens ordning,
// avbockat längst ner. Underlager: Ändra lista, ändra vara, fråga kategori, Klar, Importera text.
import { norm, parseEntry, storeOf, groups, search, suggestions, qtyText, catById, CATS, UNITS, TYPES, activeLists, left, listIcon, NAME_CHARS, NOTE_CHARS, listSum, priceText } from '../store.js';
import { S, el, cur, today, dayDate, shortDate, itemName, isEn, storeClass } from '../ui.js';

const typeOf = (l) => storeOf(S.state, l)?.type || 'food';
export const visibleCats = () => CATS.filter((c) => !S.state.hidden.includes(c.id));
// Sökträffar under fältet (ritas om vid varje tangent utan att hela vyn ritas om).
const QTY_RE = /^\s*\d+(?:[.,]\d+)?\s*(?:st|g|kg|l|dl|förp)?\s+/i;
export function addResults() {
  const l = cur(); if (!l || !S.q.trim()) return [];
  const inList = new Map(l.items.filter((x) => !x.done).map((x) => [norm(x.name), x]));
  const hits = results(), typed = parseEntry(S.q).name;
  const rows = hits.map((h, i) => {
    const there = inList.get(norm(h.name));
    return el('li', {}, el('button', { class: 'res-row', 'data-act': 'ares', 'data-i': i },
      el('span', { class: 'res-icon', 'aria-hidden': 'true', text: catById(h.cat).icon }),
      el('span', { class: 'res-name', 'data-no-tr': '', text: isEn() && h.en ? h.en : h.name }),
      el('small', { class: 'res-cat', text: catById(h.cat).name + (h.own ? ' · egen' : '') + (there ? ` · i listan${there.n ? ' (' + qtyText(there) + ')' : ''}` : '') })));
  });
  // Som Fitness buddys snabbval: det man skrev går alltid att lägga till som det är, även utan träff.
  if (typed && !hits.some((h) => norm(h.name) === norm(typed) || norm(h.en) === norm(typed)))
    rows.push(el('li', {}, el('button', { class: 'res-row res-typed', 'data-act': 'aadd' },
      el('span', { class: 'res-icon', 'aria-hidden': 'true', text: '+' }),
      el('span', { class: 'res-name' }, el('span', { text: 'Lägg till' }), el('span', { 'data-no-tr': '', text: ` ”${typed}”` })))));
  return rows;
}
export const results = () => { const l = cur(); return l ? search(S.state, S.q.replace(QTY_RE, ''), typeOf(l), 8) : []; };
export const suggest = () => { const l = cur(); return l ? suggestions(S.state, l, today()) : []; };

// Summa (2026-12-08): "≈ 245 kr" när några varor har pris; "kvar 120 kr" när något är avbockat.
export function sumText(l) {
  const s = listSum(l);
  if (!s.priced) return '';
  return `≈ ${priceText(s.sum)}${s.left !== s.sum && !l.x ? ` (kvar ${priceText(s.left)})` : ''}`;
}
function itemRow(it, big = false, act = 'itog') {
  const q = qtyText(it), sel = act === 'isel', on = sel ? S.sel.includes(it.id) : !!it.done;
  return el('li', { class: 'item-li' + (it.done ? ' done' : '') + (sel ? ' sel' + (on ? ' on' : '') : ''), 'data-id': it.id },
    el('button', { class: 'item-row' + (big ? ' big' : ''), 'data-act': act, 'data-id': it.id, 'aria-pressed': String(on) },
      el('span', { class: 'item-box', 'aria-hidden': 'true', text: on ? '✓' : '' }),
      el('span', { class: 'item-main' },
        el('span', { class: 'item-name', 'data-no-tr': '' }, q ? el('b', { class: 'item-qty', text: q + ' ' }) : null, itemName(it)),
        it.note ? el('small', { class: 'item-note', 'data-no-tr': '', text: it.note }) : null),
      it.p ? el('span', { class: 'item-price', text: priceText(it.p) }) : null),
    big || sel ? null : el('button', { class: 'icon sm', 'data-act': 'iedit', 'data-id': it.id, 'aria-label': `Ändra: ${itemName(it)}`, text: '⋯' }));
}
export function itemGroups(l, big = false, act = 'itog') {
  const st = storeOf(S.state, l);
  const gs = groups(l, st, false), done = l.items.filter((x) => x.done);
  return [
    gs.map((g) => el('section', { class: 'cat-group' },
      el('h3', { class: 'cat-h' }, el('span', { class: 'cat-ic', 'aria-hidden': 'true', text: catById(g.cat).icon }), el('span', { class: 'cat-name', text: catById(g.cat).name }),
        el('span', { class: 'cat-n', 'aria-hidden': 'true', 'data-no-tr': '', text: String(g.items.length) })),
      el('ul', { class: 'items' }, g.items.map((it) => itemRow(it, big, act))))),
    done.length ? el('section', { class: 'cat-group done-group' }, el('h3', { class: 'cat-h', text: `Avbockat (${done.length})` }),
      el('ul', { class: 'items' }, groups(l, st, true).flatMap((g) => g.items).map((it) => itemRow(it, big, act)))) : null,
  ];
}

// Behållaren som app.js ritar om när en vara bockas av (inte hela vyn).
export const itemBox = (l, big = false, act = 'itog', cls = '') => el('div', { id: 'items', class: cls || null, 'data-list': l.id, 'data-big': big ? '1' : '0', 'data-act': act }, itemGroups(l, big, act));
export function viewList() {
  const l = cur(); if (!l) return null;
  if (S.ask) return viewAsk(l);
  if (S.item) return viewItem(l);
  if (S.finish) return viewFinish(l);
  if (S.imp) return viewImport(l);
  const st = storeOf(S.state, l), n = l.items.length;
  const meta = [st && st.name !== l.name ? st.name : '', l.date ? dayDate(l.date) : '', l.x ? `klar ${shortDate(l.x)}` : ''].filter(Boolean).join(' · ');
  const head = el('div', { class: 'add-top ' + storeClass(st) },
    el('button', { class: 'icon', 'data-act': 'lclose', 'aria-label': 'Stäng', text: '✕' }),
    el('span', { class: 'list-icon tile', 'aria-hidden': 'true', text: listIcon(S.state, l) }),
    el('div', { class: 'head-main' }, el('h1', { class: 'add-title', 'data-no-tr': '', text: l.name }),
      meta || n ? el('small', { class: 'muted' }, meta, n && !l.x ? el('span', {}, meta ? ' · ' : '', el('span', { class: 'nowrap left-n', text: `${left(l)} av ${n} kvar` })) : null,
        sumText(l) ? el('span', {}, meta || (n && !l.x) ? ' · ' : '', el('span', { class: 'nowrap list-sum', text: sumText(l) })) : null) : null),
    l.x ? null : el('button', { class: 'link', 'data-act': 'leditopen', 'aria-pressed': String(S.ledit), text: S.ledit ? 'Klar' : 'Ändra' }));
  if (l.x) return el('section', { class: 'card layer list-view' }, head, itemGroups(l, false, 'none'),
    el('div', { class: 'list-actions' },
      el('button', { class: 'btn-filled pill', 'data-act': 'hagain', 'data-id': l.id, text: 'Handla igen' }),
      el('button', { class: 'btn-tonal pill', 'data-act': 'lshare', text: 'Dela som text' }),
      el('button', { class: 'link danger', 'data-act': 'ldel', text: 'Ta bort' })));
  if (S.sel) return el('section', { class: 'card layer list-view' }, head, selBar(l), itemGroups(l, false, 'isel'));
  return el('section', { class: 'card layer list-view' }, head,
    S.ledit ? listEdit(l) : null,
    el('div', { class: 'add-wrap' },
      el('input', { type: 'search', id: 'add-q', class: 'search', value: S.q, placeholder: 'Lägg till vara', 'aria-label': 'Lägg till vara', autocomplete: 'off', enterkeyhint: 'done', maxlength: 120 }),
      el('ul', { class: 'add-res', id: 'add-res' }, addResults())),
    el('div', { id: 'sugg' }, suggBox()),
    S.state.tpls.length ? el('div', { class: 'chips tpl-chips' }, el('span', { class: 'muted small', text: 'Från mall:' }),
      S.state.tpls.map((t) => el('button', { class: 'chip', 'data-act': 'tplapply', 'data-id': t.id, 'data-no-tr': '', text: t.name }))) : null,
    n ? itemBox(l) : [el('p', { class: 'muted empty-hint', text: 'Skriv en vara ovan, t.ex. 2 mjölk, 500 g köttfärs eller jeans strl 32.' })] /* 2026-11-28: inga färdiga mallar – bara egna (Spara som mall) */,
    el('div', { class: 'list-actions' },
      el('button', { class: 'btn-filled pill', 'data-act': 'lfinish', text: '✓ Klar' }),
      el('button', { class: 'btn-tonal pill', 'data-act': 'lshare', disabled: !n, text: 'Dela som text' }),
      el('button', { class: 'btn-tonal pill', 'data-act': 'lqr', disabled: !n, text: 'QR-kod' }),
      el('button', { class: 'btn-tonal pill', 'data-act': 'impopen', text: 'Importera text' }),
      el('button', { class: 'btn-tonal pill', 'data-act': 'tplsave', disabled: !n, text: 'Spara som mall' })));
}
export function suggBox() {
  const sug = suggest();
  return sug.length ? el('div', { class: 'sugg' },
    el('details', { class: 'sugg-why' }, el('summary', {}, el('h2', { class: 'sub-h', text: 'Förslag' }), el('span', { class: 'why-link', text: 'Varför?' })),
      el('p', { class: 'muted small', text: 'Förslagen bygger på dina klara listor: varor som inte bockades av förra gången, som fanns på de flesta av butikens senaste listor, eller som du brukar köpa med jämna mellanrum och snart behöver igen.' })),
    el('div', { class: 'chips' }, sug.map((s, i) => el('button', { class: 'chip sugg-chip', 'data-act': 'sugg', 'data-i': i, title: suggWhy(s) },
      el('span', { 'data-no-tr': '', text: '+ ' + itemName(s) }), el('small', { class: 'why', text: suggWhy(s) }))))) : null;
}
export const suggWhy = (s) => (s.kind === 'forgot' ? 'ej avbockad sist' : s.kind === 'usual' ? `${s.times} av ${s.of} senaste` : `var ${s.every}:e dag · ${s.since} d sedan`);

// Markeringsläget (som Budget buddy): tryck för att markera, sedan Flytta eller Ta bort för alla på en gång.
function selBar(l) {
  const n = S.sel.length, others = activeLists(S.state).filter((x) => x !== l);
  return el('div', { class: 'mark-bar' },
    el('div', { class: 'mark-top' }, el('b', { text: n ? `${n} markerade` : 'Tryck på varor för att markera dem' }),
      el('button', { class: 'link', 'data-act': 'selall', text: n === l.items.length ? 'Avmarkera alla' : 'Markera alla' })),
    el('div', { class: 'mark-actions' },
      el('label', { class: 'field mark-move' }, el('span', { text: 'Flytta till' }), el('select', { 'data-act': 'selmove', disabled: !n }, el('option', { value: '', text: '–' }),
        others.map((x) => el('option', { value: x.id, 'data-no-tr': '', text: x.name })), el('option', { value: '+', text: '+ Ny lista' }))),
      el('button', { class: 'btn-tonal pill danger', 'data-act': 'seldel', disabled: !n, text: 'Ta bort' }),
      el('button', { class: 'btn-filled pill', 'data-act': 'selclose', text: 'Klar' })));
}

function listEdit(l) {
  return el('div', { class: 'ledit' },
    el('label', { class: 'field' }, el('span', { text: 'Namn' }), el('input', { type: 'text', maxlength: NAME_CHARS, value: l.name, 'data-act': 'lname', autocomplete: 'off' })),
    el('label', { class: 'field' }, el('span', { text: 'Butik' }),
      el('select', { 'data-act': 'lstore' }, el('option', { value: '', text: 'Ingen' }),
        S.state.stores.map((s) => el('option', { value: s.id, selected: l.store === s.id, 'data-no-tr': '', text: `${s.icon} ${s.name}` })))),
    el('label', { class: 'field' }, el('span', { text: 'Datum' }), el('input', { type: 'date', value: l.date || '', 'data-act': 'ldate' })),
    l.items.length > 1 ? el('div', { class: 'row-actions' }, el('button', { class: 'link', 'data-act': 'selopen', text: 'Markera flera varor' })) : null,
    l.items.some((x) => x.done) ? el('div', { class: 'row-actions' },
      el('button', { class: 'link', 'data-act': 'luncheck', text: 'Bocka ur alla' }),
      el('button', { class: 'link', 'data-act': 'lcleardone', text: `Ta bort avbockade (${l.items.filter((x) => x.done).length})` })) : null,
    el('div', { class: 'row-actions' }, el('button', { class: 'link danger', 'data-act': 'ldel', text: 'Ta bort listan' })));
}

function viewItem(l) {
  const it = l.items.find((x) => x.id === S.item); if (!it) { S.item = null; return viewList(); }
  const others = activeLists(S.state).filter((x) => x !== l);
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' }, el('button', { class: 'icon', 'data-act': 'iclose', 'aria-label': 'Stäng', text: '✕' }),
      el('h1', { class: 'add-title', 'data-no-tr': '', text: itemName(it) })),
    el('label', { class: 'field' }, el('span', { text: 'Namn' }), el('input', { type: 'text', maxlength: NAME_CHARS, value: itemName(it), 'data-act': 'iname', autocomplete: 'off' })),
    el('div', { class: 'qty-row' },
      el('label', { class: 'field' }, el('span', { text: 'Antal' }), el('input', { type: 'text', inputmode: 'decimal', maxlength: 9, value: it.n != null ? String(it.n).replace('.', ',') : '', 'data-act': 'iqty', id: 'i-qty', autocomplete: 'off' })),
      el('label', { class: 'field' }, el('span', { text: 'Enhet' }), el('select', { 'data-act': 'iunit' }, UNITS.map((u) => el('option', { value: u, selected: (it.unit || 'st') === u, text: u }))))),
    el('label', { class: 'field' }, el('span', { text: 'Anteckning' }), el('input', { type: 'text', maxlength: NOTE_CHARS, value: it.note || '', placeholder: 'T.ex. blå, strl 32', 'data-act': 'inote', autocomplete: 'off' })),
    el('label', { class: 'field' }, el('span', { text: 'Pris (kr, valfritt)' }), el('input', { type: 'text', inputmode: 'decimal', maxlength: 10, value: it.p ? priceText(it.p).replace(' kr', '') : '', placeholder: 'T.ex. 24,90', 'data-act': 'iprice', autocomplete: 'off' })),
    el('label', { class: 'field' }, el('span', { text: 'Kategori' }), el('select', { 'data-act': 'icat' }, CATS.map((c) => el('option', { value: c.id, selected: it.cat === c.id, text: `${c.icon} ${c.name}` })))),
    el('label', { class: 'field' }, el('span', { text: 'Flytta till' }), el('select', { 'data-act': 'imove' }, el('option', { value: '', text: '–' }),
      others.map((x) => el('option', { value: x.id, 'data-no-tr': '', text: x.name })), el('option', { value: '+', text: '+ Ny lista' }))),
    el('div', { class: 'row-actions' }, el('button', { class: 'link danger', 'data-act': 'idel', text: 'Ta bort' }), el('button', { class: 'btn-filled pill', 'data-act': 'iclose', text: 'Klar' })));
}

function viewAsk(l) {
  const a = S.ask;
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' }, el('button', { class: 'icon', 'data-act': 'askclose', 'aria-label': 'Stäng', text: '✕' }),
      el('h1', { class: 'add-title', text: 'Vilken kategori?' })),
    el('p', {}, el('b', { 'data-no-tr': '', text: a.entry.name }), el('span', { class: 'muted', text: ' – ny vara. Appen kommer ihåg kategorin.' })),
    el('div', { class: 'chips cat-chips' }, visibleCats().map((c) => el('button', { class: 'chip' + (a.cat === c.id ? ' on' : ''), 'data-act': 'askcat', 'data-id': c.id, 'aria-pressed': String(a.cat === c.id) },
      el('span', { 'aria-hidden': 'true', text: c.icon + ' ' }), c.name))),
    el('div', { class: 'row-actions end' }, el('button', { class: 'btn-text', 'data-act': 'askclose', text: 'Avbryt' }), el('button', { class: 'btn-filled pill', 'data-act': 'askcat', 'data-id': a.cat, text: 'Lägg till' })));
}

function viewFinish(l) {
  const rest = l.items.filter((x) => !x.done), others = activeLists(S.state).filter((x) => x !== l);
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' }, el('button', { class: 'icon', 'data-act': 'fclose', 'aria-label': 'Stäng', text: '✕' }), el('h1', { class: 'add-title', text: 'Klar med listan?' })),
    el('p', { text: rest.length === 1 ? '1 vara är inte avbockad:' : `${rest.length} varor är inte avbockade:` }),
    el('p', { class: 'muted', 'data-no-tr': '', text: rest.map(itemName).join(', ') }),
    el('div', { class: 'stack' },
      el('button', { class: 'btn-filled pill', 'data-act': 'fnew', text: 'Flytta till en ny lista' }),
      others.map((x) => el('button', { class: 'btn-tonal pill', 'data-act': 'fmove', 'data-id': x.id }, 'Flytta till ', el('span', { 'data-no-tr': '', text: x.name }))),
      el('button', { class: 'btn-text', 'data-act': 'fonly', text: 'Bara klar – låt dem stå kvar' })));
}

// Läs QR-kod (2026-12-08): kameran och webbläsarens egen BarcodeDetector (Chrome på Android). Bilden lämnar aldrig telefonen.
export const canScan = () => typeof self.BarcodeDetector === 'function' && !!navigator.mediaDevices?.getUserMedia;
function viewImport(l) {
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' }, el('button', { class: 'icon', 'data-act': 'impclose', 'aria-label': 'Stäng', text: '✕' }), el('h1', { class: 'add-title', text: 'Importera text' })),
    el('p', { class: 'muted small', text: 'Klistra in en lista från ett sms, anteckningar eller en annan app – en vara per rad eller med komman. Punkter, kryssrutor, antal (2 mjölk, mjölk x2) och anteckningar förstås, och varje vara får en kategori.' }),
    el('div', { class: 'chips' }, el('button', { class: 'btn-tonal pill imp-paste', 'data-act': 'imppaste', text: 'Klistra in från urklipp' }),
      canScan() ? el('button', { class: 'btn-tonal pill', 'data-act': 'qrscan', text: '📷 Läs QR-kod' }) : null),
    el('div', { id: 'qr-scan', class: 'qr-scan', hidden: true }),
    el('textarea', { id: 'imp-text', rows: 8, autocomplete: 'off', placeholder: '2 mjölk\nbröd\ntandkräm' }),
    el('div', { class: 'row-actions end' }, el('button', { class: 'btn-text', 'data-act': 'impclose', text: 'Avbryt' }), el('button', { class: 'btn-filled pill', 'data-act': 'impdo', text: 'Lägg till' })));
}
