// Vy: Historik – klara listor, senast först, under månadsrubriker. Sök på vara. Handla igen kopierar listan.
import { doneLists, norm, listIcon, storeOf, historyStats, catById } from '../store.js';
import { S, el, shortDate, itemName, loc, storeClass, today, setOpen } from '../ui.js';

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
      // 2026-11-28: en gammal handling kan sparas som mall direkt från Historik.
      el('div', { class: 'hist-actions' },
        el('button', { class: 'link', 'data-act': 'tplsave', 'data-id': l.id, text: 'Spara som mall' }),
        el('button', { class: 'link', 'data-act': 'hagain', 'data-id': l.id, text: 'Handla igen' }))));
  }
  if (ls.length > (S.hlimit || 100)) out.push(el('button', { class: 'link', 'data-act': 'hmore', text: 'Visa fler' }));
  return out;
}
// SVG utan style-attribut (CSP): bara geometri som attribut, färger via klasser i styles.css.
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) { if (k === 'text') n.textContent = v; else n.setAttribute(k, String(v)); }
  for (const c of kids.flat()) if (c) n.append(c);
  return n;
}
function monthChart(ms) {
  const W = 320, H = 132, top = 18, base = 104, max = Math.max(1, ...ms.map((m) => m.n)), slot = W / ms.length, bw = Math.min(32, slot * 0.56);
  const label = (k) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1).toLocaleDateString(loc(), { month: 'short' }).replace('.', '');
  const sum = ms.map((m) => `${label(m.key)} ${m.n}`).join(', ');
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': sum, 'data-no-tr': '' },
    svg('line', { class: 'ch-axis', x1: 0, x2: W, y1: base + 0.5, y2: base + 0.5 }),
    ms.map((m, i) => {
      const h = m.n ? Math.max(4, Math.round(((base - top) * m.n) / max)) : 0, x = Math.round(i * slot + (slot - bw) / 2), cx = Math.round(i * slot + slot / 2);
      return svg('g', {},
        h ? svg('rect', { class: 'ch-bar' + (i === ms.length - 1 ? ' now' : ''), x, y: base - h, width: Math.round(bw), height: h, rx: 6 }) : null,
        svg('text', { class: 'ch-val', x: cx, y: base - h - 5, 'text-anchor': 'middle', text: String(m.n) }),
        svg('text', { class: 'ch-lbl', x: cx, y: base + 20, 'text-anchor': 'middle', text: label(m.key) }));
    }));
}
const barRow = (icon, name, n, max, cls = '', noTr = true) => el('li', { class: 'bar-li ' + cls },
  el('span', { class: 'bar-ic', 'aria-hidden': 'true', text: icon }),
  el('span', { class: 'bar-main' }, el('span', { class: 'bar-top' }, el('span', { class: 'bar-name', 'data-no-tr': noTr ? '' : null, text: name }), el('b', { class: 'bar-n', 'data-no-tr': '', text: String(n) })),
    el('progress', { class: 'bar-p', max, value: n, 'aria-hidden': 'true' })));
function statsCard() {
  const st = historyStats(S.state, today());
  if (!st.lists) return null;
  const maxT = st.top[0]?.n || 1, maxS = st.stores[0]?.n || 1;
  return el('details', { class: 'card stats', 'data-sec': 'stats', open: setOpen.has('stats') },
    el('summary', { class: 'stats-sum' }, el('span', { class: 'set-title', text: 'Statistik' }), el('span', { class: 'set-hint', text: st.lists === 1 ? '1 klar lista' : `${st.lists} klara listor` })),
    el('h3', { class: 'sub-h', text: 'Klara listor per månad' }), monthChart(st.months),
    st.top.length ? [el('h3', { class: 'sub-h', text: 'Mest köpta varor' }),
      el('ol', { class: 'bars' }, st.top.map((t) => barRow(catById(t.cat).icon, itemName(t), t.n, maxT)))] : null,
    el('h3', { class: 'sub-h', text: 'Per butik' }),
    el('ul', { class: 'bars' }, st.stores.map((x) => barRow(x.store ? x.store.icon : '🛍️', x.store ? x.store.name : 'Ingen butik', x.n, maxS, storeClass(x.store), !!x.store))));
}
export function viewHistory() {
  return [
    el('h1', { class: 'view-title', text: 'Historik' }),
    statsCard(),
    el('input', { type: 'search', id: 'h-q', class: 'search', value: S.hq, placeholder: 'Sök vara, t.ex. tandkräm', 'aria-label': 'Sök vara', autocomplete: 'off' }),
    el('div', { id: 'hist-list' }, historyList()),
  ];
}
