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
  return [
    el('div', { class: 'shop-head ' + storeClass(st) },
      el('span', { class: 'list-icon tile big', 'aria-hidden': 'true', text: listIcon(S.state, l) }),
      el('div', { class: 'head-main' }, el('h1', { class: 'view-title', 'data-no-tr': '', text: l.name }),
        el('small', { class: 'muted' }, n ? el('span', { class: 'left-n', text: `${left(l)} av ${n} kvar` }) : 'Tom lista', st && st.name !== l.name ? el('span', { 'data-no-tr': '', text: ' · ' + st.name }) : null))),
    n ? el('progress', { class: 'shop-progress', max: n, value: n - left(l), 'aria-label': 'Avbockat' }) : null,
    all.length > 1 ? el('div', { class: 'chips shop-pick' }, all.map((x) => el('button', { class: 'chip' + (x === l ? ' on' : ''), 'data-act': 'shoppick', 'data-id': x.id, 'aria-pressed': String(x === l), 'data-no-tr': '', text: x.name }))) : null,
    n ? el('section', { class: 'card shop' }, itemBox(l, true, 'stog')) : el('p', { class: 'muted', text: 'Listan är tom. Lägg till varor under Listor.' }),
    n && !left(l) ? el('button', { class: 'primary', 'data-act': 'shopdone', 'data-id': l.id, text: '✓ Allt avbockat – klar' }) : null,
  ];
}
