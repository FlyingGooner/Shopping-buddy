// Enhetstester för store.js (ES-modul), körs i Node: node tools/node-unit.mjs tools/tests/unit.test.js. Samma T-API som i de andra apparna.
// data/items.js är ett vanligt skript: det körs här med vm i globalt scope (self = globalThis), precis som i webbläsaren.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parsePrice, priceText, listSum, defaults, validate, parseEntry, qtyText, search, lookup, guessCat, rememberOwn, addItem, newList, newStore, groups, storeOrder, moveCat, dateGroups,
  shopList, finishList, moveItems, copyList, trashList, restoreList, purgeTrash, saveTemplate, applyTemplate, usualItems, paceItems, forgottenItems, suggestions,
  listText, parseLines, boughtCount, historyStats, addDays, validDate, cleanText, importLines, exportText, importText, nextSaturday, catalogue, CAT_IDS, LIM, VERSION } from '../../store.js';

globalThis.self = globalThis;
vm.runInThisContext(readFileSync(new URL('../../data/items.js', import.meta.url), 'utf8'));
const T0 = '2026-11-28';   // lördag
const names = (l) => l.items.map((x) => x.name);
const doneList = (s, store, x, items) => { const l = newList(s, { store }, x); for (const n of items) addItem(l, { name: n, cat: lookup(s, n)?.cat || 'other' }).item.done = 1; finishList(s, l, x); return l; };

T.test('katalog: 300–450 varor, unika id, giltiga kategorier, sv och en', () => {
  const c = catalogue();
  T.ok(c.length >= 300 && c.length <= 450, 'antal ' + c.length);
  T.eq(new Set(c.map((x) => x.id)).size, c.length);
  T.ok(c.every((x) => CAT_IDS.includes(x.cat) && x.sv && x.en), 'kategori och namn');
  for (const cat of ['hygiene', 'clothes', 'shoes', 'pharmacy', 'pets', 'kids', 'home', 'cleaning']) T.ok(c.some((x) => x.cat === cat), cat);
});
T.test('defaults och validate: skräp ger tomt, aldrig undantag', () => {
  for (const junk of [null, 1, 'x', [], { lists: 'x', stores: 5, own: [null, 1], tpls: [{}], hidden: ['nej', 'pets', 'pets'], trashDays: 3 }]) {
    const s = validate(junk);
    T.eq([s.version, s.lists, s.stores, s.own, s.tpls], [VERSION, [], [], [], []]);
  }
  T.eq(validate({ hidden: ['nej', 'pets', 'pets', 'other'] }).hidden, ['pets']);
  T.eq(defaults().trashDays, 30);
});
T.test('validate: listor, varor och butiker rensas', () => {
  const s = validate({ stores: [{ id: 's1', name: ' Coop ', type: 'food', order: ['bread', 'x', 'bread'] }, { id: 's1', name: 'Dubblett' }, { id: 'bad id', name: 'X' }, { id: 's2', name: 'Y', type: 'hm' }],
    lists: [
      { id: 'l1', name: 'Coop', store: 's1', date: '2026-02-30', c: '2026-11-01', u: '2026-10-01', items: [{ id: 'i1', name: 'Mjölk', cat: 'dairy', n: 2, unit: 'kg', done: 'ja' }, { id: 'i1', name: 'Dubbel', cat: 'dairy' }, { id: 'i2', name: '', cat: 'dairy' }, { id: 'i3', name: 'X', cat: 'nope', n: -1, unit: 'g' }] },
      { id: 'l2', name: '', c: '2026-11-01' }, { id: '__proto__', name: 'X', c: '2026-11-01' }, { id: 'l3', name: 'Z', store: 'saknas', c: 'igår' },
    ] });
  T.eq(s.stores.map((x) => [x.id, x.name, x.type, x.order]), [['s1', 'Coop', 'food', ['bread']], ['s2', 'Y', 'other', undefined]]);
  T.eq(s.lists.length, 1);
  const l = s.lists[0];
  T.eq([l.date, l.u, l.items.length], [undefined, '2026-11-01', 2]);
  T.eq(l.items[0], { id: 'i1', name: 'Mjölk', cat: 'dairy', n: 2, unit: 'kg', done: 1 });
  T.eq(l.items[1], { id: 'i3', name: 'X', cat: 'other' });
});
T.test('validate: gränser – 200 varor per lista, äldsta klara rensas över 5 000', () => {
  const items = Array.from({ length: 250 }, (_, i) => ({ id: 'i' + i, name: 'V' + i, cat: 'other' }));
  T.eq(validate({ lists: [{ id: 'a', name: 'A', c: T0, items }] }).lists[0].items.length, LIM.items);
  const lists = Array.from({ length: LIM.done + 3 }, (_, i) => ({ id: 'd' + i, name: 'D', c: '2020-01-01', x: `20${20 + Math.floor(i / 365) % 70}-01-01`.replace(/^20(\d\d)/, (m, y) => '20' + y), items: [] }));
  lists[0].x = '2026-01-01';
  const s = validate({ lists });
  T.eq(s.lists.length, LIM.done);
  T.ok(s.lists.some((l) => l.id === 'd0'), 'nyast behålls');
});
T.test('tolkning: "2 mjölk", "500 g köttfärs", "jeans strl 32", "1,5 l mjölk", "tröja (blå)"', () => {
  T.eq(parseEntry('2 mjölk'), { n: 2, name: 'Mjölk' });
  T.eq(parseEntry('500 g köttfärs'), { n: 500, unit: 'g', name: 'Köttfärs' });
  T.eq(parseEntry('jeans strl 32'), { note: 'strl 32', name: 'Jeans' });
  T.eq(parseEntry('1,5 l mjölk'), { n: 1.5, unit: 'l', name: 'Mjölk' });
  T.eq(parseEntry('tröja (blå)'), { note: 'blå', name: 'Tröja' });
  T.eq(parseEntry('3 st ägg, ekologiska'), { n: 3, note: 'ekologiska', name: 'Ägg' });
  T.eq(parseEntry('bröd'), { name: 'Bröd' });
  T.eq(parseEntry('  '), { name: '' });
  T.eq([qtyText({ n: 1.5, unit: 'l' }), qtyText({ n: 2 }), qtyText({})], ['1,5 l', '2', '']);
});
T.test('sökning: början först, sv och en, sökord utan prickar, egna varor vinner', () => {
  const s = defaults();
  T.eq(search(s, 'tand')[0].name, 'Tandkräm');
  T.eq(search(s, 'tooth')[0].name, 'Tandkräm');
  T.eq(search(s, 'tandkram')[0].name, 'Tandkräm');
  T.ok(search(s, 'mjöl').slice(0, 2).some((h) => h.name === 'Mjölk'), 'mjöl');
  T.eq(search(s, 'alvedon')[0].cat, 'pharmacy');
  rememberOwn(s, 'Tandkräm', 'pharmacy');
  T.eq([search(s, 'tandkr')[0].name, search(s, 'tandkr')[0].cat, search(s, 'tandkr').filter((h) => h.name === 'Tandkräm').length], ['Tandkräm', 'pharmacy', 1]);
});
T.test('sökning: butikstypen styr – kläder först i klädbutik', () => {
  const s = defaults();
  T.eq(search(s, 'stru', 'clothes')[0].cat, 'clothes');
  s.hidden = ['clothes'];
  T.ok(!search(s, 'jeans', 'clothes').some((h) => h.cat === 'clothes'), 'dold kategori syns inte');
});
T.test('gissning och egna varor: okänd vara får gissad kategori och kommer ihåg den', () => {
  const s = defaults();
  T.eq(lookup(s, 'pepparkakshus'), null);
  T.eq(guessCat(s, 'ekologisk mjölk'), 'dairy');
  T.eq(guessCat(s, 'grmpf'), 'other');
  T.eq(guessCat(s, 'grmpf', 'clothes'), 'clothes');
  rememberOwn(s, 'Pepparkakshus', 'bread');
  T.eq(lookup(s, 'pepparkakshus'), { name: 'Pepparkakshus', cat: 'bread' });
  rememberOwn(s, 'pepparkakshus', 'snacks');
  T.eq([s.own.length, s.own[0].cat], [1, 'snacks']);
});
T.test('acceptans: Coop (mat) och Lager 157 (kläder) – rätt kategori och ordning, dubblett ökar antal', () => {
  const s = defaults();
  const coop = newStore(s, 'Coop', 'food'), lager = newStore(s, 'Lager 157', 'clothes');
  const a = newList(s, { store: coop.id, date: T0 }, T0), b = newList(s, { store: lager.id }, T0);
  T.eq([a.name, b.name], ['Coop', 'Lager 157']);
  for (const t of ['2 mjölk', 'bröd', 'tandkräm']) { const e = parseEntry(t), h = lookup(s, e.name); addItem(a, { ...e, name: h.name, cat: h.cat, ref: h.ref }); }
  const e = parseEntry('jeans strl 32'), h = lookup(s, e.name); addItem(b, { ...e, name: h.name, cat: h.cat, ref: h.ref });
  T.eq(groups(a, coop).map((g) => [g.cat, names({ items: g.items })]), [['bread', ['Bröd']], ['dairy', ['Mjölk']], ['hygiene', ['Tandkräm']]]);
  T.eq(b.items[0], { id: b.items[0].id, name: 'Jeans', cat: 'clothes', note: 'strl 32', ref: 'jeans' });
  T.eq(a.items.find((x) => x.name === 'Mjölk').n, 2);
  T.eq(addItem(a, { name: 'mjölk', cat: 'dairy' }).merged, true);
  T.eq([a.items.length, a.items.find((x) => x.name === 'Mjölk').n], [3, 3]);
  // gångordning: Bröd före Frukt & grönt
  addItem(a, { name: 'Bananer', cat: 'produce' });
  T.eq(groups(a, coop)[0].cat, 'produce');
  T.ok(moveCat(coop, 'bread', -1));
  T.eq(groups(a, coop).map((g) => g.cat).slice(0, 2), ['bread', 'produce']);
  T.eq(storeOrder(lager).slice(0, 2), ['clothes', 'shoes']);
});
T.test('avbockat hamnar i egen grupp; Klar flyttar till historiken, resten till en ny lista', () => {
  const s = defaults(), st = newStore(s, 'Coop', 'food'), l = newList(s, { store: st.id }, T0);
  for (const n of ['Mjölk', 'Bröd', 'Ägg']) addItem(l, { name: n, cat: lookup(s, n).cat });
  l.items[0].done = 1;
  T.eq(groups(l, st, true).flatMap((g) => g.items).map((x) => x.name), ['Mjölk']);
  T.ok(!groups(l, st).some((g) => g.items.some((x) => x.done)));
  finishList(s, l, T0);
  const to = newList(s, { name: l.name, store: l.store }, T0);
  T.eq(moveItems(l, to, l.items.filter((x) => !x.done)), 2);
  T.eq([names(l), names(to), !!l.x, !!to.x], [['Mjölk'], ['Bröd', 'Ägg'], true, false]);
});
T.test('datumgrupper: Idag (även passerat), Imorgon, Den här veckan, Senare, Utan datum; tomma bort', () => {
  const s = defaults();
  for (const [n, d] of [['a', '2026-11-27'], ['b', T0], ['c', '2026-11-29'], ['d', '2026-12-05'], ['e', '']]) newList(s, { name: n, date: d }, T0);
  T.eq(dateGroups(s, T0).map((g) => [g.id, g.lists.map((l) => l.name)]), [['today', ['a', 'b']], ['tomorrow', ['c']], ['later', ['d']], ['none', ['e']]]);
  T.eq(dateGroups(s, '2026-11-23').find((g) => g.id === 'week').lists.map((l) => l.name), ['a', 'b', 'c']);
  T.eq(nextSaturday('2026-11-26'), T0); T.eq(nextSaturday(T0), T0);
});
T.test('Handla: dagens lista, annars senast öppnade', () => {
  const s = defaults(), a = newList(s, { name: 'A' }, T0), b = newList(s, { name: 'B', date: T0 }, T0);
  T.eq(shopList(s, T0), b);
  b.date = '2026-12-24'; s.last = a.id;
  T.eq(shopList(s, T0), a);
  T.eq(shopList(defaults(), T0), null);
});
T.test('acceptans: efter tre klara Coop-listor med mjölk föreslås mjölk', () => {
  const s = defaults(), coop = newStore(s, 'Coop', 'food');
  doneList(s, coop.id, '2026-11-07', ['Mjölk', 'Kaffe']);
  doneList(s, coop.id, '2026-11-14', ['Mjölk']);
  let next = newList(s, { store: coop.id }, T0);
  T.ok(!suggestions(s, next, T0).some((x) => x.name === 'Mjölk' && x.kind === 'usual'), 'två räcker inte');
  doneList(s, coop.id, '2026-11-21', ['Mjölk']);
  T.eq(usualItems(s, next).map((x) => [x.name, x.times]), [['Mjölk', 3]]);
  T.ok(suggestions(s, next, T0).some((x) => x.name === 'Mjölk'));
  addItem(next, { name: 'Mjölk', cat: 'dairy' });
  T.ok(!suggestions(s, next, T0).some((x) => x.name === 'Mjölk'), 'inte om den redan står på listan');
});
T.test('takt och glömt sist', () => {
  const s = defaults(), coop = newStore(s, 'Coop', 'food'), lager = newStore(s, 'Lager 157', 'clothes');
  for (const d of ['2026-09-01', '2026-09-15', '2026-09-29']) doneList(s, coop.id, d, ['Tandkräm']);
  const l = newList(s, { store: coop.id }, T0);
  T.eq(paceItems(s, l, '2026-10-10').length, 0, 'inte förfallen än');
  T.eq(paceItems(s, l, T0).map((x) => [x.name, x.every]), [['Tandkräm', 14]]);
  T.eq(paceItems(s, newList(s, { store: lager.id }, T0), T0).length, 0, 'inte i klädbutiken');
  const prev = newList(s, { store: coop.id }, T0); addItem(prev, { name: 'Ägg', cat: 'dairy' }); addItem(prev, { name: 'Smör', cat: 'dairy' }).item.done = 1; finishList(s, prev, '2026-10-30');
  T.eq(forgottenItems(s, l).map((x) => x.name), ['Ägg']);
  T.eq(suggestions(s, l, T0)[0].kind, 'forgot');
  T.ok(suggestions(s, l, T0, 1).length === 1);
});
T.test('acceptans: dela som text och importera text ger samma varor', () => {
  const s = defaults(), st = newStore(s, 'Coop', 'food'), a = newList(s, { store: st.id }, T0);
  importLines(s, a, '2 mjölk\n500 g köttfärs\njeans strl 32\nbröd\n1,5 l juice');
  a.items.find((x) => x.name === 'Bröd').done = 1;
  const txt = listText(a, st);
  T.ok(txt.includes('☐ 2 Mjölk') && txt.includes('✓ Bröd') && txt.includes('☐ Jeans (strl 32)') && txt.startsWith('🛒 Coop\n1/5 ✓'), txt);
  const b = newList(s, { store: st.id }, T0);
  importLines(s, b, txt);
  const strip = (l) => l.items.map(({ id, ...x }) => x).sort((x, y) => x.name.localeCompare(y.name));
  T.eq(strip(b), strip(a));
  T.eq(parseLines('Rubrik\n\n🥛 Mejeri\n- Mjölk\n• Ost\n[x] Ägg').map((x) => [x.name, !!x.done]), [['Mjölk', false], ['Ost', false], ['Ägg', true]]);
  T.eq(parseLines('mjölk\nbröd').length, 2);
});
T.test('mallar: spara (ersätter vid samma namn) och lägg till', () => {
  const s = defaults(), l = newList(s, { name: 'Tacokväll' }, T0);
  addItem(l, { name: 'Tortillabröd', cat: 'bread' }); addItem(l, { name: 'Köttfärs', cat: 'meat', n: 500, unit: 'g' });
  l.items[0].done = 1;
  T.eq(saveTemplate(s, l, '').replaced, false);
  T.eq(s.tpls[0].items, [{ name: 'Tortillabröd', cat: 'bread' }, { name: 'Köttfärs', cat: 'meat', n: 500, unit: 'g' }]);
  T.eq(saveTemplate(s, l, 'tacokväll').replaced, true);
  T.eq(saveTemplate(s, newList(s, {}, T0), 'Tom'), null);
  const m = newList(s, {}, T0); addItem(m, { name: 'Köttfärs', cat: 'meat', n: 400, unit: 'g' });
  T.eq(applyTemplate(m, s.tpls[0]), 2);
  T.eq(m.items.map((x) => [x.name, x.n]), [['Köttfärs', 900], ['Tortillabröd', undefined]]);
});
T.test('handla igen, papperskorg', () => {
  const s = defaults(), l = newList(s, { name: 'Coop' }, T0); addItem(l, { name: 'Mjölk', cat: 'dairy' }).item.done = 1; finishList(s, l, T0);
  const c = copyList(s, l, T0);
  T.eq([c.name, c.items[0].done, c.x, c.items[0].name], ['Coop', undefined, undefined, 'Mjölk']);
  trashList(s, c, T0);
  T.eq([s.lists.includes(c), s.trash.length], [false, 1]);
  const r = restoreList(s, c.id); T.eq(r.id, c.id);
  trashList(s, r, '2026-10-01');
  T.eq(purgeTrash(s, T0), 1);
});
T.test('export → import ger samma data; trasig text ändrar inget', () => {
  const s = defaults(), st = newStore(s, 'Coop', 'food'), l = newList(s, { store: st.id, date: T0 }, T0);
  addItem(l, { name: 'Mjölk', cat: 'dairy', n: 2, ref: 'mjolk' }); rememberOwn(s, 'Pepparkakshus', 'bread'); s.hidden = ['pets'];
  const r = importText(exportText(s, T0));
  T.eq([r.error, r.lists, r.exported], [undefined, 1, T0]);
  T.eq(r.data, validate(JSON.parse(JSON.stringify(s))));
  T.eq(r.data.lists[0].items[0].ref, 'mjolk');
  T.ok(importText('{trasig').error && importText('{"app":"annan","format":1,"data":{}}').error && importText('').error);
  const bad = JSON.parse(exportText(s, T0)); bad.data.lists.push({ id: 'x', name: '' }, 5);
  T.eq(importText(JSON.stringify(bad)).skipped, 2);
});

T.test('Runda 2: sökning – lika bra träffar sorteras efter hur ofta varan köpts', () => {
  const s = defaults();
  const a = search(s, 'ost', 'food', 8).map((h) => h.name);
  const pick = a.find((n, i) => i > 0 && search(s, 'ost', 'food', 8)[i].s === search(s, 'ost', 'food', 8)[0].s);
  if (pick) { doneList(s, '', '2026-11-01', [pick]); doneList(s, '', '2026-11-02', [pick]); T.eq(search(s, 'ost', 'food', 8)[0].name, pick); }
  T.eq(boughtCount(s).get(pick ? pick.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : 'x') || 0, pick ? 2 : 0);
});

/* ---------- Runda 6: kantfall ---------- */
T.test('Runda 6: datum runt årsskiftet och sommartid', () => {
  T.eq(addDays('2026-12-31', 1), '2027-01-01');
  T.eq(addDays('2027-03-27', 1), '2027-03-28'); T.eq(addDays('2027-03-28', 1), '2027-03-29');   // sommartid
  T.eq(addDays('2026-10-24', 1), '2026-10-25'); T.eq(addDays('2026-10-25', 1), '2026-10-26');   // vintertid
  T.eq(nextSaturday('2026-12-28'), '2027-01-02');
  T.eq(nextSaturday('2027-01-02'), '2027-01-02');
  T.eq([validDate('2027-02-29'), validDate('2028-02-29'), validDate('2026-13-01'), validDate('x')], [false, true, false, false]);
  const s = defaults(); const a = newList(s, { name: 'Nyår', date: '2027-01-01' }, '2026-12-31');
  T.eq(dateGroups(s, '2026-12-31').map((g) => g.id), ['tomorrow']); T.ok(a);
  T.eq(dateGroups(s, '2026-12-28').map((g) => g.id), ['week'], 'måndag 28/12 → söndag 3/1 är samma vecka');
});
T.test('Runda 6: långa namn, emoji och höger-till-vänster', () => {
  const t = cleanText('a' + '🍕'.repeat(40), 60);
  T.ok(!/[\uD800-\uDBFF]$/.test(t), 'ingen halv emoji i slutet');
  T.ok(cleanText('a‮bc') === 'a bc', 'riktningstecken tas bort');
  const s = defaults(), l = newList(s, { name: 'x'.repeat(500) }, T0);
  T.eq(l.name.length, 60);
  T.eq(addItem(l, { name: 'שלום 🍞', cat: 'bread' }).item.name, 'שלום 🍞');
  T.eq(parseEntry('2 🍌').n, 2);
});
T.test('Runda 6: dubbletter – samma namn med olika skiftläge/accent slås ihop', () => {
  const s = defaults(), l = newList(s, {}, T0);
  addItem(l, { name: 'Mjölk', cat: 'dairy' }); addItem(l, { name: 'MJÖLK', cat: 'dairy' }); addItem(l, { name: ' mjölk ', cat: 'dairy' });
  T.eq(l.items.length, 1); T.eq(l.items[0].n, 3);
  const a = newList(s, { name: 'Coop' }, T0), b = newList(s, { name: 'Coop' }, T0);
  T.ok(a && b && a.id !== b.id, 'två listor får heta samma');
});
T.test('Runda 6: skräpimport kastar aldrig, stora listor kapas', () => {
  for (const junk of ['', 'null', '[]', '{"app":"shopping-buddy","format":1,"data":[]}', '{"app":"shopping-buddy","format":1,"data":{"lists":[{"id":1,"items":"x"}]}}', '﻿{}', '{"app":"x"}']) {
    const r = importText(junk); T.ok(r && (r.error || r.data), junk);
  }
  const items = Array.from({ length: 1000 }, (_, i) => ({ id: 'i' + i, name: 'Vara ' + i, cat: 'other' }));
  const v = validate({ lists: [{ id: 'l', name: 'Stor', c: T0, u: T0, items }] });
  T.ok(v.lists[0].items.length <= LIM.items, 'högst ' + LIM.items);
  const s = defaults(), l = newList(s, {}, T0);
  for (let i = 0; i < LIM.items; i++) addItem(l, { name: 'v' + i, cat: 'other' });
  T.eq(addItem(l, { name: 'en till', cat: 'other' }), null);
  T.eq(importLines(s, l, 'a\nb'), 0, 'full lista tar inte emot fler');
});
T.test('Runda 7: inklistrad text från anteckningsappar – kryssrutor, numrering, rubriker hoppas över', () => {
  const r = parseLines('Inköp:\n- 2 mjölk\n☐ ost\n☑ smör\n1. kaffe\n2) te\n\n   \n✅ banan');
  T.eq(r.map((e) => [e.name, e.done || 0]), [['Mjölk', 0], ['Ost', 0], ['Smör', 1], ['Kaffe', 0], ['Te', 0], ['Banan', 1]]);
  T.eq(parseLines('1.5 kg potatis\nbröd').map((e) => e.name), ['Potatis', 'Bröd'], '1.5 kg är antal, ingen numrering');
});

T.test('Förbättring 3: ofta köpt lyfts en nivå i sökningen, cache följer listorna', () => {
  const s = defaults();
  const word = search(s, 'kram', 'food', 8).find((h) => h.s === 1);
  if (word) {
    T.ok(search(s, 'kram', 'food', 8)[0].name !== word.name || search(s, 'kram')[0].s === 1);
    doneList(s, '', '2026-11-01', [word.name]);
    T.eq(search(s, 'kram', 'food', 8)[0].name, word.name, 'ofta köpt först');
  }
  const t0 = Date.now(); for (let i = 0; i < 200; i++) search(s, 'm' + 'jölk'.slice(0, i % 4)); T.ok(Date.now() - t0 < 1500, 'snabb');
});

T.test('Förbättring 4: butikens färg ur fast palett', () => {
  const s = validate({ stores: [{ id: 's1', name: 'A', type: 'food', color: 'teal' }, { id: 's2', name: 'B', color: '#ff0000' }] });
  T.eq([s.stores[0].color, s.stores[1].color], ['teal', undefined]);
});


T.test('Förbättring 7: statistik – mest köpt, per butik, per månad', () => {
  const s = defaults(); s.stores.push({ id: 's1', name: 'Coop', type: 'food', icon: '🛒' });
  doneList(s, 's1', '2026-11-01', ['Mjölk', 'Bröd']); doneList(s, 's1', '2026-10-02', ['Mjölk']); doneList(s, '', '2026-06-02', ['Ost']);
  const st = historyStats(s, T0);
  T.eq(st.lists, 3);
  T.eq([st.top[0].name, st.top[0].n], ['Mjölk', 2]);
  T.eq(st.stores.map((x) => [x.store?.id || '', x.n]), [['s1', 2], ['', 1]]);
  T.eq(st.months.map((m) => m.key), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  T.eq(st.months.map((m) => m.n), [1, 0, 0, 0, 1, 1]);
  T.eq(historyStats(s, '2026-01-15', 2).months.map((m) => m.key), ['2025-12', '2026-01'], 'årsskifte');
});

T.test('Förbättring 8: klistra in från andra appar – komman, x2, numrerat', () => {
  T.eq(parseLines('mjölk, bröd; 6 ägg').map((x) => [x.name, x.n || 0]), [['Mjölk', 0], ['Bröd', 0], ['Ägg', 6]]);
  T.eq(parseLines('• Mjölk x2\n• 3x bananer\n• Ost').map((x) => [x.name, x.n || 0]), [['Mjölk', 2], ['Bananer', 3], ['Ost', 0]]);
  T.eq(parseLines('1. Kaffe\n2) Te').map((x) => x.name), ['Kaffe', 'Te']);
});
T.test('pris per vara och summa per lista (2026-12-08)', () => {
  T.eq([parsePrice('24,90'), parsePrice('12'), parsePrice(' 5 kr '), parsePrice(''), parsePrice('abc'), parsePrice('-3'), parsePrice('1,234')], [2490, 1200, 500, null, undefined, undefined, undefined]);
  T.eq([priceText(2490), priceText(1200)], ['24,90 kr', '12 kr']);
  const st = validate({ version: VERSION, lists: [{ id: 'l1', name: 'A', c: '2026-11-01', u: '2026-11-01', items: [
    { id: 'i1', name: 'Mjölk', cat: 'dairy', p: 2490 }, { id: 'i2', name: 'Bröd', cat: 'bread', p: 3000, done: 1 }, { id: 'i3', name: 'Ost', cat: 'dairy', p: -5 }, { id: 'i4', name: 'Smör', cat: 'dairy', p: 1.5 }] }] });
  const l = st.lists[0];
  T.eq(l.items.map((x) => x.p ?? null), [2490, 3000, null, null], 'ogiltiga priser tas bort');
  T.eq(listSum(l), { sum: 5490, left: 2490, priced: 2 });
});
