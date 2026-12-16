// Vy: Listor – aktiva listor grupperade efter datum, och lagret + Ny lista.
import { dateGroups, storeOf, left, listIcon, TYPES, TYPE_IDS, addDays, nextSaturday, LIM, NAME_CHARS, STORE_CHARS } from '../store.js';
import { S, el, today, dayDate, itemName, storeClass } from '../ui.js';

export function listRow(l, act = 'lopen') {
  const st = storeOf(S.state, l), n = l.items.length, k = left(l), mk = act === 'lmark', on = mk && S.lsel.includes(l.id);
  const names = l.items.filter((x) => !x.done).slice(0, 4).map(itemName).join(', ');
  return el('li', { class: 'list-li ' + storeClass(st) + (n && !k ? ' all-done' : '') + (on ? ' marked' : '') },
    el('button', { class: 'list-row', 'data-act': act, 'data-id': l.id, ...(mk ? { role: 'checkbox', 'aria-checked': String(on) } : {}) },
      mk ? el('span', { class: 'sel-box', 'aria-hidden': 'true', text: on ? '✓' : '' }) : el('span', { class: 'list-icon tile', 'aria-hidden': 'true', text: listIcon(S.state, l) }),
      el('span', { class: 'list-main' },
        el('span', { class: 'list-top' }, el('span', { class: 'list-name', 'data-no-tr': '', text: l.name }),
          l.date ? el('span', { class: 'list-date' + (l.date < today() ? ' late' : ''), text: dayDate(l.date) }) : null),
        st && st.name !== l.name ? el('small', { class: 'list-store', 'data-no-tr': '', text: st.name }) : null,
        el('small', { class: 'list-info' }, n ? (k ? `${k} av ${n} kvar` : 'Allt avbockat') : 'Tom lista',
          names ? el('span', { class: 'list-names', 'data-no-tr': '', text: ' · ' + names }) : null),
        n ? el('progress', { class: 'list-prog', max: n, value: n - k, 'aria-hidden': 'true' }) : null)));
  // Skärmläsare: kortet läses som en knapp med namn, butik, datum och hur mycket som är kvar (texterna ovan).
}

// Snabbstarter i tomläget: namn + butikstyp (en butik av den typen väljs om den finns).
export const QUICK = [['Veckohandling', 'food', '🛒'], ['Apotek', 'pharmacy', '💊'], ['Kläder', 'clothes', '👕']];
// Cirkelrad överst på Listor (Design v6, mönster från Instagram): listorna som cirklar, ring i appens färg = varor kvar. Tryck → listan.
function listStories(lists) {
  return el('div', { class: 'g-stories list-stories no-swipe', role: 'list', 'aria-label': 'Snabbval' }, lists.slice(0, 12).map((l) => {
    const k = left(l);
    return el('button', { class: 'g-story' + (k ? ' g-new' : ''), role: 'listitem', 'data-act': 'lopen', 'data-id': l.id, 'aria-label': l.name, 'data-no-tr': '' },
      el('span', { class: 'g-story-ring' }, el('span', { class: 'g-story-in', 'aria-hidden': 'true', text: listIcon(S.state, l) })),
      el('span', { class: 'g-story-lbl', 'data-no-tr': '', text: l.name }));
  }), el('button', { class: 'g-story g-add', role: 'listitem', 'data-act': 'nlopen', 'aria-label': 'Ny lista' },
    el('span', { class: 'g-story-ring' }, el('span', { class: 'g-story-in', 'aria-hidden': 'true', text: '+' })), el('span', { class: 'g-story-lbl', text: 'Ny lista' })));
}
export function viewLists() {
  const g = dateGroups(S.state, today());
  if (!g.length) return [
    el('h1', { class: 'view-title', text: 'Listor' }),
    el('section', { class: 'card empty empty-start' },
      el('div', { class: 'empty-icon', 'aria-hidden': 'true', text: '🛒' }),
      el('h2', { class: 'empty-title', text: 'Inga listor än' }),
      el('p', { class: 'muted', text: 'Gör en lista för ett tillfälle eller en butik. Varorna sorteras i butikens gångordning.' }),
      el('h3', { class: 'sub-h', text: 'Snabbstart' }),
      el('div', { class: 'chips quick-chips' }, QUICK.map(([name, type, icon]) => el('button', { class: 'chip', 'data-act': 'nlquick', 'data-id': type },
        el('span', { 'aria-hidden': 'true', text: icon + ' ' }), el('span', { text: name })))),
      S.state.tpls.length ? [el('h3', { class: 'sub-h', text: 'Från mall' }),
        el('div', { class: 'chips' }, S.state.tpls.slice(0, 6).map((t) => el('button', { class: 'chip', 'data-act': 'nltpl', 'data-id': t.id, 'data-no-tr': '', text: t.name })))] : null,
      el('button', { class: 'primary empty-new', 'data-act': 'nlopen', text: '+ Ny lista' })),
  ];
  // Markera listor (2026-11-28): Markera i rubrikraden → tryck på listor → Ta bort (papperskorgen, Ångra) eller Klar (till Historik).
  if (S.lsel) {
    const all = g.flatMap((x) => x.lists), n = S.lsel.length;
    return [
      el('div', { class: 'mark-bar lists-mark' },
        el('div', { class: 'mark-top' }, el('b', { text: n ? `${n} markerade` : 'Tryck på listor för att markera dem' }),
          el('button', { class: 'link', 'data-act': 'lselall', text: n === all.length ? 'Avmarkera alla' : 'Markera alla' })),
        el('div', { class: 'mark-actions' },
          el('button', { class: 'btn-tonal pill', 'data-act': 'lseldone', disabled: !n, text: 'Till Historik' }),
          el('button', { class: 'btn-tonal pill danger', 'data-act': 'lseldel', disabled: !n, text: 'Ta bort' }),
          el('button', { class: 'btn-filled pill', 'data-act': 'lselclose', text: 'Klar' }))),
      g.map((x) => el('section', { class: 'group' }, el('h2', { text: x.name }), el('ul', { class: 'lists' }, x.lists.map((l) => listRow(l, 'lmark'))))),
    ];
  }
  return [
    el('div', { class: 'title-row' }, el('h1', { class: 'view-title', text: 'Listor' }),
      el('button', { class: 'link', 'data-act': 'lselopen', text: 'Markera' })),
    listStories(g.flatMap((x) => x.lists)),
    g.map((x) => el('section', { class: 'group' }, el('h2', { text: x.name }), el('ul', { class: 'lists' }, x.lists.map((l) => listRow(l))))),
    el('button', { class: 'primary new-fab', 'data-act': 'nlopen', text: '+ Ny lista' }),
  ];
}

// + Ny lista (lager): namn, butik (välj eller skapa), datum.
export function viewNewList() {
  const n = S.newList, t = today();
  const dates = [['today', 'Idag', t], ['tomorrow', 'Imorgon', addDays(t, 1)], ['sat', 'Lördag', nextSaturday(t)], ['own', 'Eget datum', ''], ['none', 'Inget', '']];
  const recent = [...new Set(S.state.lists.map((l) => l.store).filter(Boolean))].map((id) => S.state.stores.find((s) => s.id === id)).filter(Boolean);
  const stores = [...recent, ...S.state.stores.filter((s) => !recent.includes(s))];
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' },
      el('button', { class: 'icon', 'data-act': 'nlclose', 'aria-label': 'Stäng', text: '✕' }),
      el('h1', { class: 'add-title', text: 'Ny lista' })),
    el('label', { class: 'field' }, el('span', { text: 'Namn (valfritt)' }),
      el('input', { type: 'text', id: 'nl-name', maxlength: NAME_CHARS, value: n.name, placeholder: 'T.ex. Lördag – Coop', autocomplete: 'off' })),
    el('h2', { class: 'sub-h', text: 'Butik' }),
    el('div', { class: 'chips' },
      el('button', { class: 'chip' + (!n.store && !n.newStore ? ' on' : ''), 'data-act': 'nlstore', 'data-id': '', 'aria-pressed': String(!n.store && !n.newStore), text: 'Ingen' }),
      stores.map((s) => el('button', { class: 'chip' + (n.store === s.id ? ' on' : ''), 'data-act': 'nlstore', 'data-id': s.id, 'aria-pressed': String(n.store === s.id) },
        el('span', { 'aria-hidden': 'true', text: s.icon + ' ' }), el('span', { 'data-no-tr': '', text: s.name }))),
      S.state.stores.length < LIM.stores ? el('button', { class: 'chip' + (n.newStore ? ' on' : ''), 'data-act': 'nlnewstore', text: '+ Ny butik' }) : null),
    n.newStore ? el('div', { class: 'pick-row' },
      el('input', { type: 'text', id: 'nl-store', maxlength: STORE_CHARS, value: n.newStore.name, placeholder: 'Butikens namn', 'aria-label': 'Butikens namn', autocomplete: 'off' }),
      el('select', { id: 'nl-type', 'aria-label': 'Typ av butik', class: 'type-sel' }, TYPE_IDS.map((k) => el('option', { value: k, selected: n.newStore.type === k, text: `${TYPES[k].icon} ${TYPES[k].name}` })))) : null,
    el('h2', { class: 'sub-h', text: 'Datum' }),
    el('div', { class: 'chips' }, dates.map(([k, label, d]) => el('button', { class: 'chip' + (n.dateMode === k ? ' on' : ''), 'data-act': 'nldate', 'data-id': k, 'aria-pressed': String(n.dateMode === k) },
      el('span', { text: label }), d && k !== 'today' && k !== 'tomorrow' ? el('span', { 'data-no-tr': '', text: ' ' + dayDate(d).replace(/^\S+ /, '') }) : null))),
    n.dateMode === 'own' ? el('label', { class: 'field' }, el('span', { text: 'Datum' }), el('input', { type: 'date', id: 'nl-date', value: n.date || '' })) : null,
    el('p', { class: 'import-error small', id: 'nl-error', role: 'alert' }),
    el('button', { class: 'primary', 'data-act': 'nlcreate', text: 'Skapa lista' }));
}
