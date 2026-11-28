// nav.js – ren logik för Bakåt (inget DOM, ingen lagring; testas i tools/tests/nav.node.mjs).
// Lager, översta först: fråga kategori (ask), ändra vara (item), Klar (finish), Importera text (imp), Ändra lista (ledit),
// öppen lista (open), + Ny lista (newList), butik i Inst. (storeEdit), Papperskorg (trash).
const ORDER = ['ask', 'item', 'finish', 'imp', 'ledit', 'open', 'newList', 'storeEdit', 'trash'];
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
