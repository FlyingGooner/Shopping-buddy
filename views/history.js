// Vy: Historik – klara listor, senast först, under månadsrubriker. Sök på vara. Handla igen kopierar listan.
import { doneLists, norm, listIcon, storeOf } from '../store.js';
import { S, el, shortDate, itemName, loc, storeClass } from '../ui.js';

const month = (k) => { const d = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1); const s = d.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };
export function historyList() {
  const q = norm(S.hq);
  let ls = doneLists(S.state);
  if (q) ls = ls.filter((l) => l.items.some((x) => norm(x.name).includes(q) || norm(itemName(x)).includes(q)));
  if (!ls.length) return el('p', { class: 'muted', text: q ? 'Ingen klar lista har den varan.' : 'Inga klara listor än. När du trycker Klar i en lista hamnar den här.' });
  const out = []; let m = '';
  for (const l of ls.slice(0, S.hlimit || 100)) {
    if (l.x.slice(0, 7) !== m) { m = l.x.slice(0, 7); out.push(el('h2', { class: 'month-h', 'data-no-tr': '', text: month(m) })); }
    const hits = q ? l.items.filter((x) => norm(x.name).includes(q) || norm(itemName(x)).includes(q)) : [];
    out.push(el('div', { class: 'hist-li ' + storeClass(storeOf(S.state, l)) },
      el('button', { class: 'list-row', 'data-act': 'lopen', 'data-id': l.id },
        el('span', { class: 'list-icon tile', 'aria-hidden': 'true', text: listIcon(S.state, l) }),
        el('span', { class: 'list-main' },
          el('span', { class: 'list-top' }, el('span', { class: 'list-name', 'data-no-tr': '', text: l.name }), el('span', { class: 'list-date', text: shortDate(l.x) })),
          el('small', { class: 'list-info' }, `${l.items.filter((x) => x.done).length} av ${l.items.length} köpta`,
            el('span', { class: 'list-names', 'data-no-tr': '', text: ' · ' + (hits.length ? hits : l.items).slice(0, 4).map(itemName).join(', ') })))),
      el('button', { class: 'link', 'data-act': 'hagain', 'data-id': l.id, text: 'Handla igen' })));
  }
  if (ls.length > (S.hlimit || 100)) out.push(el('button', { class: 'link', 'data-act': 'hmore', text: 'Visa fler' }));
  return out;
}
export function viewHistory() {
  return [
    el('h1', { class: 'view-title', text: 'Historik' }),
    el('input', { type: 'search', id: 'h-q', class: 'search', value: S.hq, placeholder: 'Sök vara, t.ex. tandkräm', 'aria-label': 'Sök vara', autocomplete: 'off' }),
    el('div', { id: 'hist-list' }, historyList()),
  ];
}
