// UI-flöden (T-API) i testbygget med tools/tests/ui-seed.json; today.txt låser idag till lördag 2026-11-28.
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const stored = () => JSON.parse(localStorage.getItem('sb.data'));
const tab = async (v) => { q(`.tabbar [data-view="${v}"]`).click(); await T.wait(); };
const act = async (a, id) => { const b = q(`[data-act="${a}"]` + (id != null ? `[data-id="${id}"]` : '')); if (!b) throw new Error('saknas: ' + a + ' ' + (id ?? '')); b.click(); await T.wait(); };
const type = async (text) => { const i = q('#add-q'); i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await T.wait(); };
const change = (e, v) => { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
const cats = () => qa('.list-view .cat-group:not(.done-group) .cat-name').map((h) => h.textContent);
const itemNames = () => qa('.list-view .cat-group:not(.done-group) .item-name').map((x) => x.textContent);
const listByName = (n, done = false) => stored().lists.find((l) => l.name === n && !!l.x === done);
const back = async () => { history.back(); await T.wait(250); };
let clip = '';
const S_clear = () => { const i = q('#add-q'); if (i) { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); } };
Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { clip = t; } }, configurable: true });

T.test('start i Listor: version, grupper efter datum', () => {
  T.ok(/^v\d+\.\d+\.\d+$/.test(q('#version').textContent), 'version');
  T.eq(qa('.group h2').map((h) => h.textContent), ['Senare']);
  T.eq(qa('.list-name').map((x) => x.textContent), ['Apoteket']);
  T.ok(q('.list-info').textContent.startsWith('2 av 2 kvar'));
  T.ok(q('.list-li.t-pharmacy .list-prog') && q('.list-icon.tile'), 'kort med ikonruta och framsteg');
});
T.test('ny lista: Coop, idag – varor hamnar i rätt kategori och ordning', async () => {
  await act('nlopen');
  await act('nlstore', 's1'); await act('nldate', 'today'); await act('nlcreate');
  T.ok(q('.list-view') && q('#add-q'), 'listan öppen');
  T.ok(!q('[data-act="starter"]'), 'inga färdiga mallar (2026-11-28)');
  for (const t of ['2 mjölk', 'bröd', 'tandkräm', 'bananer']) await type(t);
  T.eq(cats(), ['Frukt & grönt', 'Bröd', 'Mejeri', 'Hygien']);
  T.eq(itemNames(), ['Bananer', 'Bröd', '2 Mjölk', 'Tandkräm']);
  const l = listByName('Coop');
  T.eq([l.store, l.date, l.items.find((x) => x.name === 'Mjölk').n], ['s1', '2026-11-28', 2]);
  await type('mjölk');
  T.eq(listByName('Coop').items.find((x) => x.name === 'Mjölk').n, 3, 'dubblett ökar antal');
});
T.test('sökning: "tand" visar Tandkräm först; tryck lägger till', async () => {
  const i = q('#add-q'); i.value = 'tand'; i.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  T.eq(q('#add-res .res-name').textContent, 'Tandkräm');
  T.ok(q('#add-res .res-cat').textContent.includes('Hygien'));
  i.value = 'tandtr'; i.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  await act('ares'); T.ok(listByName('Coop').items.some((x) => x.name === 'Tandtråd'));
  T.eq(q('#add-q').value, '', 'fältet töms');
  const inp = q('#add-q'); inp.focus();
  await type('tandbo');
  T.ok(listByName('Coop').items.some((x) => x.name === 'Tandborste'), 'Enter tar bästa träffen');
  T.ok(q('#add-q') === inp && document.activeElement === inp, 'samma fält, behåller fokus');
  inp.value = 'tand'; inp.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  T.ok(document.activeElement === q('#add-res .res-row'), 'pil ner till träffarna');
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  T.eq([inp.value, qa('#add-res li').length], ['', 0], 'Escape tömmer');
});
T.test('förslag: butikens vanliga (Kaffe i 3 av 4) – tryck lägger till', async () => {
  const chips = qa('.sugg-chip').map((c) => c.textContent);
  T.ok(chips.some((c) => c.startsWith('+ Kaffe')), chips.join('|'));
  T.ok(!chips.some((c) => c.includes('Mjölk')), 'mjölk bara i två listor');
  q('.sugg-chip').click(); await T.wait();
  T.ok(listByName('Coop').items.some((x) => x.name === 'Kaffe'));
});
T.test('okänd vara frågar kategori en gång och kommer ihåg den', async () => {
  await type('pepparkakshus');
  T.ok(q('[data-act="askcat"]'), 'frågan visas');
  await act('askcat', 'bread');
  T.eq(listByName('Coop').items.find((x) => x.name === 'Pepparkakshus').cat, 'bread');
  T.ok(stored().own.some((o) => o.name === 'Pepparkakshus' && o.cat === 'bread'));
  await type('2 pepparkakshus');
  T.ok(!q('[data-act="askcat"]'), 'frågar inte igen');
});
T.test('bocka av med ett tryck → Avbockat, Ångra', async () => {
  const id = listByName('Coop').items.find((x) => x.name === 'Bröd').id;
  const scroller = q('#add-q');
  await act('itog', id);
  T.eq(listByName('Coop').items.find((x) => x.id === id).done, 1);
  T.ok(q(`.item-li.done[data-id="${id}"]`), 'raden bockas direkt');
  await T.until(() => q('.done-group .item-name')?.textContent === 'Bröd', 'flyttad till Avbockat');
  T.ok(q('#add-q') === scroller, 'vyn ritades inte om, bara varorna');
  T.ok(q('.cat-h .cat-n'), 'antal i kategorirubriken');
  q('#snack-action').click(); await T.wait();
  T.eq(listByName('Coop').items.find((x) => x.id === id).done, undefined, 'Ångra');
});
T.test('ändra vara: anteckning och antal', async () => {
  const id = listByName('Coop').items.find((x) => x.name === 'Bananer').id;
  await act('iedit', id);
  change(q('[data-act="inote"]'), 'ekologiska'); change(q('[data-act="iqty"]'), '6'); await T.wait();
  await act('iclose');
  const it = listByName('Coop').items.find((x) => x.id === id);
  T.eq([it.note, it.n], ['ekologiska', 6]);
});
T.test('pris på en vara ger summa i listans rubrik (2026-12-08)', async () => {
  const id = listByName('Coop').items.find((x) => x.name === 'Bananer').id;
  await act('iedit', id);
  change(q('[data-act="iprice"]'), 'abc'); await T.wait();
  T.eq(q('[data-act="iprice"]').value, '', 'skräp ignoreras');
  change(q('[data-act="iprice"]'), '24,90'); await T.wait();
  T.eq(listByName('Coop').items.find((x) => x.id === id).p, 2490);
  await act('iclose');
  T.ok(/24,90 kr/.test(q(`.item-li[data-id="${id}"] .item-price`).textContent), 'pris i raden');
  T.ok(/≈ 24,90 kr/.test(q('.list-sum').textContent), 'summa i rubriken');
  T.ok(!q('[data-act="qrscan"]') || typeof BarcodeDetector === 'function', 'QR-knappen bara med BarcodeDetector');
});
T.test('Bakåt stänger listan innan fliken byts', async () => {
  await tab('history'); await tab('lists');
  await act('lopen', listByName('Coop').id);
  T.ok(q('.list-view'));
  await back();
  T.ok(!q('.list-view') && q('[data-act="nlopen"]'), 'listan stängd, fortfarande Listor');
  await back();
  T.eq(location.hash, '#history');
  await tab('lists');
});
T.test('gångordning: Bröd före Frukt & grönt sorterar om listan', async () => {
  await tab('settings');
  await act('sopen', 's1');
  await act('sup', 'bread');
  T.eq(stored().stores[0].order.slice(0, 2), ['bread', 'produce']);
  // Dra Mejeri (3:e) överst med handtaget, sedan tillbaka med pilarna
  const li = q('.order-li[data-id="dairy"]'), h = li.querySelector('.drag-h'), top = q('.order-li').getBoundingClientRect();
  const pe = (t, y) => h.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientY: y }));
  pe('pointerdown', li.getBoundingClientRect().top + 5); pe('pointermove', top.top + 2); pe('pointerup', top.top + 2); await T.wait();
  T.eq(stored().stores[0].order.slice(0, 3), ['dairy', 'bread', 'produce'], 'dragen');
  await act('sdown', 'dairy'); await act('sdown', 'dairy');
  T.eq(stored().stores[0].order.slice(0, 3), ['bread', 'produce', 'dairy'], 'pilar');
  await act('scolor', 'teal'); await act('siconpick', '🧺');
  T.eq([stored().stores[0].color, stored().stores[0].icon], ['teal', '🧺']);
  await act('scolor', ''); T.eq(stored().stores[0].color, undefined, 'typens färg');
  await act('siconpick', '🛒');
  await tab('lists');
  await act('lopen', listByName('Coop').id);
  T.eq(cats().slice(0, 2), ['Bröd', 'Frukt & grönt']);
  await act('lclose');
});
T.test('Lager 157 (kläder): jeans strl 32 → Kläder med anteckning', async () => {
  await act('nlopen'); await act('nlnewstore');
  q('#nl-store').value = 'Lager 157'; q('#nl-store').dispatchEvent(new Event('input', { bubbles: true }));
  change(q('#nl-type'), 'clothes');
  await act('nlcreate');
  await type('jeans strl 32');
  const l = listByName('Lager 157');
  T.eq([stored().stores.find((s) => s.name === 'Lager 157').type, l.items[0].name, l.items[0].cat, l.items[0].note], ['clothes', 'Jeans', 'clothes', 'strl 32']);
  const i = q('#add-q'); i.value = 'stru'; i.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  T.ok(q('#add-res .res-cat').textContent.startsWith('Kläder'), 'kläder först i klädbutik');
  await act('lclose');
});
T.test('flytta vara mellan listor', async () => {
  await act('lopen', listByName('Coop').id);
  await type('strumpor');
  const id = listByName('Coop').items.find((x) => x.name === 'Strumpor').id;
  await act('iedit', id);
  change(q('[data-act="imove"]'), listByName('Lager 157').id); await T.wait();
  T.ok(!listByName('Coop').items.some((x) => x.name === 'Strumpor') && listByName('Lager 157').items.some((x) => x.name === 'Strumpor'));
});
T.test('dela som text och importera text ger samma varor', async () => {
  await act('lshare'); await T.wait(100);
  T.ok(clip.includes('☐ 3 Mjölk') && clip.includes('☐ 6 Bananer (ekologiska)'), clip);
  const before = listByName('Coop').items.map(({ id, ...x }) => x);
  await act('lclose'); await act('nlopen'); q('#nl-name').value = 'Kopia'; await act('nlcreate');
  await act('impopen');
  q('#imp-text').value = clip; await act('impdo');
  // priset (p) följer inte med i texten (2026-12-08)
  const strip = (a) => a.map(({ ref, p, ...x }) => Object.fromEntries(Object.entries(x).sort())).sort((x, y) => x.name.localeCompare(y.name));
  T.eq(strip(listByName('Kopia').items.map(({ id, ...x }) => x)), strip(before));
  await act('leditopen'); await act('ldel');
  T.ok(!listByName('Kopia') && stored().trash.some((l) => l.name === 'Kopia'), 'i papperskorgen');
});
T.test('Handla: dagens lista med stor text, bara bocka av', async () => {
  await tab('shop');
  T.eq(q('.shop-head .view-title').textContent, 'Coop');
  T.ok(q('.item-row.big') && !q('.card.shop [data-act="iedit"]'));
  const id = listByName('Coop').items.find((x) => x.name === 'Mjölk').id;
  await act('stog', id);
  T.eq(listByName('Coop').items.find((x) => x.id === id).done, 1);
  T.ok(q('.shop-top progress.shop-progress'), 'framsteg överst');
  const Lid = listByName('Coop').id, all = stored().lists.find((x) => x.id === Lid).items.filter((x) => !x.done);
  T.ok(!q('.shop-done'), 'inte klar än');
  for (const it of all) { q(`[data-act="stog"][data-id="${it.id}"]`).click(); }
  await T.until(() => q('.shop-done'), 'Klar-läget');
  T.ok(!q('.card.shop') && q('.done-title').textContent === 'Klar!', 'varorna dolda');
  await act('shopundo', Lid); T.ok(q('.card.shop'), 'Visa varorna');
  await act('stog', all[0].id); await T.until(() => !q('.shop-done'), 'urbockad → inte klar');
  for (const it of all.slice(1)) await act('stog', it.id);
  await T.until(() => stored().lists.find((x) => x.id === Lid).items.filter((x) => x.done).length === 1, 'tillbaka');
});
T.test('Klar: ej avbockat flyttas till en ny lista, listan till Historik', async () => {
  await tab('lists');
  await act('lopen', listByName('Coop').id);
  await act('lfinish');
  T.ok(q('[data-act="fnew"]'), 'frågar om resten');
  await act('fnew');
  const done = listByName('Coop', true) && stored().lists.filter((l) => l.name === 'Coop' && l.x && l.x === '2026-11-28')[0];
  T.eq(done.items.map((x) => x.name), ['Mjölk']);
  T.ok(listByName('Coop').items.some((x) => x.name === 'Bröd') && !listByName('Coop').items.some((x) => x.name === 'Mjölk'), 'resten i en ny lista');
});
T.test('efter tre klara Coop-listor med mjölk föreslås mjölk', async () => {
  await act('lopen', listByName('Coop').id);
  T.ok(qa('.sugg-chip').some((c) => c.textContent.startsWith('+ Mjölk')), qa('.sugg-chip').map((c) => c.textContent).join('|'));
  await act('lclose');
});
T.test('Historik: månadsrubriker, sök på vara, handla igen', async () => {
  await tab('history');
  T.eq(qa('.month-h').map((h) => h.textContent), ['November 2026', 'Oktober 2026']);
  const s = q('#h-q'); s.value = 'ägg'; s.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  T.eq(qa('.hist-li').length, 1);
  const nt = stored().tpls.length, hid = q('.hist-li [data-act="hagain"]').dataset.id;
  await act('tplsave', hid);   // 2026-11-28: spara en klar handling som mall
  T.eq(stored().tpls.length, nt + 1);
  T.ok(stored().tpls.some((t) => t.name === stored().lists.find((l) => l.id === hid).name), 'mallen finns');
  const n = stored().lists.filter((l) => !l.x).length;
  await act('hagain');
  T.eq(stored().lists.filter((l) => !l.x).length, n + 1);
  T.ok(q('.list-view') && location.hash === '#lists', 'ny lista öppen i Listor');
  await act('lclose');
});
T.test('papperskorg: återställ', async () => {
  await tab('settings'); await act('trashopen');
  q('[data-act="trest"]').click(); await T.wait();
  T.ok(listByName('Kopia'), 'tillbaka');
  await act('trashclose');
});
T.test('Runda 1: Bakåt stänger en öppen ruta, inte vyn bakom', async () => {
  await tab('settings'); await act('trashopen');
  q('#del-dialog').showModal(); await T.wait();
  await back();
  T.ok(!q('#del-dialog').open, 'rutan stängd'); T.ok(q('[data-act="trashclose"]'), 'papperskorgen kvar');
  q('#del-dialog').showModal(); await T.wait(); q('#del-cancel').click(); await T.wait(250);
  T.ok(!q('#del-dialog').open && q('[data-act="trashclose"]'), 'Avbryt stänger bara rutan');
  await back(); T.ok(!q('[data-act="trashclose"]'), 'nästa Bakåt stänger papperskorgen');
});
T.test('Runda 1: Bocka ur alla och Ta bort avbockade (Ångra)', async () => {
  await tab('lists'); await act('lopen', listByName('Coop').id);
  const id = listByName('Coop').items[0].id; await act('itog', id);
  await act('leditopen');
  const n = listByName('Coop').items.length, d = listByName('Coop').items.filter((x) => x.done).length;
  T.ok(d >= 1, 'något avbockat');
  await act('luncheck'); T.eq(listByName('Coop').items.filter((x) => x.done).length, 0);
  q('#snack-action').click(); await T.wait();
  await act('lcleardone'); T.eq(listByName('Coop').items.length, n - d);
  q('#snack-action').click(); await T.wait(); T.eq(listByName('Coop').items.length, n);
  await act('lclose');
});
T.test('Runda 2: sökträffen visar vad som redan finns i listan, och det skrivna går att lägga till', async () => {
  await act('lopen', listByName('Coop').id);
  const i = q('#add-q'); i.value = 'ägg'; i.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  T.ok(qa('#add-res .res-cat').some((x) => x.textContent.includes('i listan')), JSON.stringify(listByName('Coop').items.map((x) => [x.name, x.done])));
  i.value = 'pepparrotskräm'; i.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  const row = q('#add-res .res-typed'); T.ok(row && row.textContent.toLowerCase().includes('pepparrotskräm'), qa('#add-res li').map((x) => x.textContent).join('|'));
  row.click(); await T.wait();
  T.ok(q('[data-act="askcat"]'), 'okänd vara → frågar kategori'); await act('askclose');
  i.value = ''; S_clear(); await act('lclose');
});
T.test('Runda 3: markera flera varor – flytta och ta bort på en gång, Bakåt lämnar läget', async () => {
  await act('lopen', listByName('Coop').id);
  for (const t of ['tvål', 'schampo', 'tandborste']) await type(t);
  const n = listByName('Coop').items.length;
  await act('leditopen'); await act('selopen');
  T.ok(q('.mark-bar') && !q('#add-q'), 'markeringsläget');
  const ids = listByName('Coop').items.filter((x) => ['Tvål', 'Schampo'].includes(x.name)).map((x) => x.id);
  for (const id of ids) await act('isel', id);
  T.ok(q('.mark-top b').textContent.startsWith('2'), q('.mark-top b').textContent);
  change(q('[data-act="selmove"]'), '+'); await T.wait();
  T.eq(listByName('Coop').items.length, n - 2);
  T.ok(!q('.mark-bar'), 'läget stängs');
  q('#snack-action').click(); await T.wait(); T.eq(listByName('Coop').items.length, n, 'Ångra');
  await act('leditopen'); await act('selopen'); await act('selall');
  await back(); T.ok(!q('.mark-bar') && q('#add-q'), 'Bakåt lämnar markeringsläget');
  await act('leditopen'); await act('selopen');
  await act('isel', ids[0]); await act('seldel'); T.eq(listByName('Coop').items.length, n - 1);
  q('#snack-action').click(); await T.wait();
  await act('lclose');
});
T.test('Runda 3: antal med decimalkomma', async () => {
  await act('lopen', listByName('Coop').id);
  const id = listByName('Coop').items[0].id; await act('iedit', id);
  change(q('#i-qty'), '1,5'); await T.wait();
  T.eq(listByName('Coop').items[0].n, 1.5); T.eq(q('#i-qty').value, '1,5');
  change(q('#i-qty'), 'abc'); await T.wait(); T.eq([listByName('Coop').items[0].n, q('#i-qty').value], [1.5, '1,5'], 'skräp ger gamla värdet');
  await act('iclose'); await act('lclose');
});
T.test('Runda 4: Handla – svep byter lista, framstegsstapel', async () => {
  await tab('shop');
  const chips = () => qa('.shop-pick .chip').map((c) => c.classList.contains('on'));
  if (qa('.shop-pick .chip').length > 1) {
    const i0 = chips().indexOf(true);
    const sw = (x0, x1) => { const card = q('.card.shop') || q('.shop-head'); const mk = (x) => new Touch({ identifier: 1, target: card, clientX: x, clientY: 300 });
      card.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(x0)], bubbles: true }));
      card.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(x1)], bubbles: true })); };
    const dir = i0 === 0 ? -1 : 1;
    sw(300, 300 + dir * 150); await T.wait();
    T.eq(chips().indexOf(true), i0 - dir, 'nästa lista');
    sw(300, 300 - dir * 150); await T.wait();
    T.eq(chips().indexOf(true), i0, 'tillbaka');
  }
  const p = q('.shop-progress'); if (p) T.ok(p.max >= p.value, 'progress');
  await tab('lists');
});
T.test('Listor: + Ny lista flyter ovanför menyn; tomläget har snabbstarter', async () => {
  await tab('lists');
  const fab = q('.new-fab'); T.ok(fab && getComputedStyle(fab).position === 'fixed', 'flytande knapp');
  T.ok(fab.getBoundingClientRect().bottom <= q('.tabbar').getBoundingClientRect().top, 'ovanför menyn');
  for (let i = 0; i < 50 && q('.list-li [data-act="lopen"]'); i++) { q('.list-li [data-act="lopen"]').click(); await T.wait(); await act('leditopen'); await act('ldel'); }
  T.ok(!q('.new-fab') && q('.empty-start'), 'tomläge utan flytande knapp');
  T.eq(qa('.quick-chips .chip').length, 3);
  await act('nlquick', 'food');
  T.ok(q('.list-view') && listByName('Veckohandling')?.store === 's1', 'lista med matbutiken');
  await act('leditopen'); await act('ldel');   // tillbaka till tomläget
  await act('nlquick', 'pharmacy');   // 2026-11-28: utan apoteksbutik skapas en, så listan får 💊
  const ap = stored().stores.find((x) => x.id === listByName('Apotek')?.store);
  T.ok(ap && ap.type === 'pharmacy' && ap.icon === '💊', JSON.stringify(ap));
  await act('lclose');
});
T.test('export → import ger samma data; ogiltig data hoppas över', async () => {
  await tab('settings'); const data = stored();
  q('details[data-sec="g-app"]').open = true; q('details[data-sec="data"]').open = true; q('details[data-sec="data-more"]').open = true;
  await T.wait();
  q('#import-text').value = '{trasig'; await act('import'); await T.wait(100);
  T.ok(q('#import-error').textContent.length > 0, 'fel visas');
  const env = { app: 'shopping-buddy', format: 1, exported: '2026-11-28', data: { ...data, lists: [...data.lists, { id: 'x', name: '' }, 7] } };
  q('#import-text').value = JSON.stringify(env); await act('import'); await T.wait(100);
  T.ok(q('#import-dialog').open && q('#imp-sum').textContent.includes('2 ogiltiga'), q('#imp-sum').textContent);
  q('#imp-ok').click(); q('#import-dialog').close(); await T.wait();
  const canon = (v) => (Array.isArray(v) ? v.map(canon).sort((a, b) => String(a?.id ?? '').localeCompare(String(b?.id ?? ''))) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, k === 'order' || k === 'items' ? x.map(canon) : canon(x)])) : v);
  T.eq(canon(stored()), canon(data));
});

T.test('Förbättring 7: statistik i Historik – SVG-diagram utan style', async () => {
  await tab('history');
  const d = q('details.stats'); T.ok(d, 'statistikkort'); d.open = true; await T.wait();
  T.eq(qa('.chart .ch-lbl').length, 6, 'sex månader');
  T.ok(!q('.chart [style]') && q('.chart').namespaceURI === 'http://www.w3.org/2000/svg');
  T.ok(qa('.stats .bar-li').length >= 2 && q('.stats .bar-name').textContent.length > 0);
  await tab('lists');
});
T.test('Förbättring 8: QR-kod av listan i en dialog (lager), Bakåt stänger', async () => {
  await tab('lists'); await act('nlopen'); q('#nl-name').value = 'QR'; await act('nlcreate');
  await type('plåster');
  await act('lqr');
  T.ok(q('#qr-dialog').open && q('#qr-box svg.qr path.qr-fg'), 'QR ritad');
  T.ok(!q('#qr-box [style]'));
  await back(); T.ok(!q('#qr-dialog').open && q('.list-view'), 'Bakåt stänger bara dialogen');
  await act('lshare'); T.ok(clip.startsWith('🛒 QR') && clip.includes('☐ Plåster'), clip);
  await act('leditopen'); await act('ldel');
});
T.test('Förbättring 9: fokus står kvar på varan efter avbockning, alla knappar har namn', async () => {
  await tab('lists'); await act('nlopen'); q('#nl-name').value = 'Fokus'; await act('nlcreate');
  await type('mjölk'); await type('bröd');
  const b = q('#items [data-act="itog"]'), id = b.dataset.id; b.focus(); b.click();
  await T.until(() => q('.done-group'), 'flyttad');
  T.eq(document.activeElement?.dataset?.id, id, 'fokus kvar');
  const noName = qa('button').filter((x) => x.offsetParent && !(x.textContent.trim() || x.getAttribute('aria-label')));
  T.eq(noName.length, 0, 'knappar utan namn');
  await act('leditopen'); await act('ldel');
});
T.test('Förbättring 10: startskyddet finns och appen har startat', () => {
  T.ok(q('#version').textContent.length > 0, 'app.js startade');
  T.ok(!q('main').textContent.includes('Appen kunde inte starta'));
});

T.test('Listor: markera listor – Ta bort med Ångra, Till Historik, Bakåt lämnar läget (2026-11-28)', async () => {
  await tab('lists');
  const open = () => stored().lists.filter((l) => !l.x);
  while (open().length < 2) { await act('nlopen'); await act('nlcreate'); await act('lclose'); }
  const n = open().length;
  await act('lselopen');
  T.ok(q('.lists-mark') && !q('.new-fab'), 'markeringsläge');
  const [a, b] = open().map((l) => l.id);
  await act('lmark', a); T.ok(q(`.list-li.marked [data-id="${a}"]`), 'markerad');
  await act('lseldel');
  T.eq(open().length, n - 1); T.ok(stored().trash.some((l) => l.id === a), 'i papperskorgen');
  q('#snack-action').click(); await T.wait();
  T.eq(open().length, n, 'Ångra');
  await act('lselopen'); await act('lmark', b); await act('lseldone');
  T.ok(stored().lists.find((l) => l.id === b).x, 'till Historik');
  q('#snack-action').click(); await T.wait();
  await act('lselopen'); history.back(); await T.wait(150);
  T.ok(!q('.lists-mark') && q('.new-fab'), 'Bakåt lämnar läget');
});
