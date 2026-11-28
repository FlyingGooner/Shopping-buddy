// nav.js – ren logik för Bakåt (inget DOM, ingen lagring; testas i tools/tests/nav.node.mjs).
// Lager, översta först: öppen <dialog> (dlg = dess id, sätts av app.js), fråga kategori (ask), ändra vara (item), Klar (finish), Importera text (imp), markeringsläget (sel = markerade id), Ändra lista (ledit),
// öppen lista (open), + Ny lista (newList), butik i Inst. (storeEdit), Papperskorg (trash).
const ORDER = ['dlg', 'ask', 'item', 'finish', 'imp', 'sel', 'ledit', 'open', 'lsel', 'newList', 'storeEdit', 'trash'];   // lsel = markerade listor i Listor (2026-11-28)
const on = (S, k) => !!S[k];
export const topLayer = (S) => ORDER.find((k) => on(S, k)) || null;
export const layerDepth = (S) => ORDER.filter((k) => on(S, k)).length;
// Stänger det översta lagret. true om något stängdes. Stängs listan stängs allt som hör till den.
export function closeTop(S) {
  const l = topLayer(S);
  if (!l) return false;
  if (l === 'open') { S.open = null; S.q = ''; }
  else S[l] = ['ledit', 'finish', 'imp', 'trash'].includes(l) ? false : null;
  return true;
}
