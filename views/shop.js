// Vy: Handla – dagens eller senast öppnade lista i butiksläge: stor text, bara bocka av. Skärmen hålls tänd (app.js, Wake Lock).
import { shopList, activeLists, left, listIcon, storeOf } from '../store.js';
import { S, el, today, storeClass } from '../ui.js';
import { itemBox } from './list.js';

export function viewShop() {
  const pick = S.shopId && activeLists(S.state).find((l) => l.id === S.shopId);
  const l = pick || shopList(S.state, today());
  if (!l) return [el('h1', { class: 'view-title', text: 'Handla' }), el('section', { class: 'card empty' }, el('p', { text: 'Ingen lista att handla från.' }),
    el('p', { class: 'muted', text: 'Gör en lista under Listor. Här visas den lista som har dagens datum eller som du senast öppnade.' }))];
  S.shopId = l.id;
  const all = activeLists(S.state), n = l.items.length, st = storeOf(S.state, l);
  const k = left(l), done = n && !k;
  return [
    el('div', { class: 'shop-top ' + storeClass(st) },
      el('div', { class: 'shop-head' },
        el('span', { class: 'list-icon tile big', 'aria-hidden': 'true', text: listIcon(S.state, l) }),
        el('div', { class: 'head-main' }, el('h1', { class: 'view-title', 'data-no-tr': '', text: l.name }),
          el('small', { class: 'muted' }, n ? el('span', { class: 'left-n', 'aria-live': 'polite', text: `${k} av ${n} kvar` }) : 'Tom lista', st && st.name !== l.name ? el('span', { 'data-no-tr': '', text: ' · ' + st.name }) : null))),
      n ? el('progress', { class: 'shop-progress', max: n, value: n - k, 'aria-label': 'Avbockat' }) : null),
    all.length > 1 ? el('div', { class: 'chips shop-pick' }, all.map((x) => el('button', { class: 'chip' + (x === l ? ' on' : ''), 'data-act': 'shoppick', 'data-id': x.id, 'aria-pressed': String(x === l), 'data-no-tr': '', text: x.name }))) : null,
    // Klar-läget: allt avbockat – en tydlig avslutning i stället för en lång lista med överstrukna varor.
    done ? el('section', { class: 'card shop-done', role: 'status' },
      el('div', { class: 'done-icon', 'aria-hidden': 'true', text: '✓' }),
      el('h2', { class: 'done-title', text: 'Klar!' }),
      el('p', { class: 'muted', text: n === 1 ? 'Varan är avbockad.' : `Alla ${n} varor är avbockade.` }),
      el('button', { class: 'btn-filled pill', 'data-act': 'shopdone', 'data-id': l.id, text: 'Flytta listan till Historik' }),
      el('button', { class: 'btn-text', 'data-act': 'shopundo', 'data-id': l.id, text: S.shopShow === l.id ? 'Dölj varorna' : 'Visa varorna' })) : null,
    n && (!done || S.shopShow === l.id) ? el('section', { class: 'card shop' }, itemBox(l, true, 'stog')) : null,
    n ? null : el('p', { class: 'muted', text: 'Listan är tom. Lägg till varor under Listor.' }),
  ];
}
