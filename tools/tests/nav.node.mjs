// Node-tester (node:test) för nav.js – den rena Bakåt-logiken. Kör: node --test tools/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topLayer, layerDepth, closeTop } from '../../nav.js';

test('bakåt: frågan om kategori ligger över varan, varan över listan', () => {
  assert.equal(topLayer({ ask: { entry: {} }, item: 'i1', open: 'l1' }), 'ask');
  assert.equal(topLayer({ item: 'i1', open: 'l1' }), 'item');
  assert.equal(topLayer({ open: 'l1', newList: null }), 'open');
  assert.equal(topLayer({ storeEdit: 's1', trash: true }), 'storeEdit');
  assert.equal(topLayer({}), null);
});
test('bakåt: ett lager i taget, sedan inget mer', () => {
  const S = { open: 'l1', ledit: true, finish: true, q: 'mj' };
  assert.equal(layerDepth(S), 3);
  assert.equal(closeTop(S), true); assert.equal(S.finish, false);
  assert.equal(closeTop(S), true); assert.equal(S.ledit, false);
  assert.equal(closeTop(S), true); assert.equal(S.open, null); assert.equal(S.q, '', 'sökfältet töms med listan');
  assert.equal(closeTop(S), false, 'dubbeltryck på Bakåt stänger inget mer');
  assert.equal(layerDepth(S), 0);
});
test('bakåt: Ny lista och Importera text är egna steg', () => {
  const S = { newList: { name: '' }, open: null };
  assert.equal(layerDepth(S), 1); closeTop(S); assert.equal(S.newList, null);
  const T = { open: 'l1', imp: true }; closeTop(T); assert.equal(T.imp, false); assert.equal(T.open, 'l1');
});
test('bakåt: en öppen ruta (dialog) ligger överst och stängs först', () => {
  const S = { dlg: 'del-dialog', open: 'l1', ledit: true };
  assert.equal(topLayer(S), 'dlg'); assert.equal(layerDepth(S), 3);
  closeTop(S); assert.equal(S.dlg, null); assert.equal(topLayer(S), 'ledit');
});
test('bakåt: markeringsläget i Listor är ett eget steg (2026-11-28)', () => {
  const S = { lsel: ['l1'] };
  assert.equal(topLayer(S), 'lsel'); assert.equal(layerDepth(S), 1);
  closeTop(S); assert.equal(S.lsel, null); assert.equal(layerDepth(S), 0);
});
