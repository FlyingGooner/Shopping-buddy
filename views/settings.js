// Vy: Inställningar – hopfällbara grupper med sektioner, som Task buddy. Butiker och varor; Allmänt: Språk, Data, appar, Hjälp.
import { COLORS, COLOR_IDS, STORE_ICONS, addDays, storageUsed, STORAGE_QUOTA, TRASH_DAYS, CATS, TYPES, TYPE_IDS, storeOrder, catById, norm, LIM, NAME_CHARS, STORE_CHARS } from '../store.js';
import { S, setOpen, el, today, shortDate, storeClass } from '../ui.js';
import { hasData, savedPassword } from './data.js';

function helpCard() {
  const frag = document.importNode((document.getElementById(self.I18N.lang() === 'en' ? 'help-tpl-en' : 'help-tpl') || document.getElementById('help-tpl')).content, true);
  const sec = frag.querySelector('.help');
  const wrap = el('details', { class: 'card set-sec help help-wrap', 'data-sec': 'help', open: setOpen.has('help') },
    el('summary', { class: 'help-title' }, el('span', { class: 'set-title', text: 'Hjälp och manual' }), el('span', { class: 'set-hint', text: 'Så funkar appen' })));
  if (sec) { sec.querySelector('h2')?.remove(); wrap.append(...sec.childNodes); }
  return wrap;
}
const APPS = [
  ['Fitness buddy', 'simple-nutrition'], ['Budget buddy', 'budget-buddy'], ['Football, not soccer', 'Football-not-soccer'], ['Shopping buddy', 'Shopping-buddy', 'shopping-buddy.html'], ['Task buddy', 'Stress-control'], ['Power buddy', 'Power-buddy', '', 'power-buddy.html'], ['Template', 'Template', '', 'template.html'],
];
function appsCard(sec) {
  return sec('apps', 'Alla mina appar', 'Öppna, ladda ner, GitHub', el('div', { class: 'dl-src' },
    APPS.map(([name, repo, own, file]) => el('div', { class: 'dl-app' }, el('b', { 'data-no-tr': '', text: name + (own ? '' : '') }), own ? el('span', { class: 'muted small', text: '(den här)' }) : null,
      Object.assign(el('a', { class: 'link', target: '_blank', rel: 'noopener', text: 'Öppna' }), { href: `https://flyinggooner.github.io/${repo}/` }),
      Object.assign(el('a', { class: 'link', download: own || file || `${repo}.html`, text: 'Ladda ner (HTML)' }), { href: own || `https://flyinggooner.github.io/${repo}/${file || `${repo}.html`}` }),
      Object.assign(el('a', { class: 'link', rel: 'noopener', target: '_blank', text: 'GitHub' }), { href: `https://github.com/FlyingGooner/${repo}` }))),
    el('p', { class: 'small', text: 'Spara som app: Android (Chrome) – tryck ⋮ och välj Installera app. iPhone (Safari) – tryck Dela och välj Lägg till på hemskärmen.' }),
    el('p', { class: 'muted small', text: 'Ladda ner (HTML) ger hela appen i en enda fil som du öppnar i webbläsaren, även utan nät. Den sparar sin data för sig – flytta data dit med en backup-fil.' })));
}

export function viewSettings() {
  const sec = (id, title, hint, ...kids) => el('details', { class: 'card set-sec', 'data-sec': id, open: setOpen.has(id) },
    el('summary', {}, el('span', { class: 'set-title', text: title }), hint ? el('span', { class: 'set-hint', text: hint }) : null),
    el('div', { class: 'set-body' }, kids));
  const group = (id, title, hint, ...kids) => el('details', { class: 'set-group-wrap', 'data-sec': 'g-' + id, open: setOpen.has('g-' + id) },
    el('summary', { class: 'set-group' }, el('span', { class: 'set-gtitle', text: title }), el('span', { class: 'set-hint', text: hint })), kids);
  const st = S.state, last = st.backup.last, old = !last || addDays(last, 30) <= today();
  const used = storageUsed(), full = used >= STORAGE_QUOTA * 0.8;
  const mb = (n) => (n / 1e6).toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let installed = false;
  try { installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { /* gammal webbläsare */ }
  const oq = norm(S.oq), own = st.own.filter((o) => !oq || norm(o.name).includes(oq)).slice(0, 100);
  return [
    el('h1', { class: 'view-title', text: 'Inställningar' }),
    group('shop', 'Butiker och varor', `${st.stores.length} butiker · ${st.tpls.length} mallar · ${st.own.length} egna varor`,
      sec('stores', 'Butiker', st.stores.length ? `${st.stores.length} st` : 'Inga',
        el('p', { class: 'muted small', text: 'Varje butik har en typ och sin egen gångordning – i den ordningen visas varorna i listan.' }),
        st.stores.length ? el('ul', { class: 'edit-list' }, st.stores.map((s) => el('li', { class: storeClass(s) },
          el('button', { class: 'store-row', 'data-act': 'sopen', 'data-id': s.id },
            el('span', { class: 'list-icon tile sm', 'aria-hidden': 'true', text: s.icon }), el('span', { class: 'list-name', 'data-no-tr': '', text: s.name }),
            el('small', { class: 'muted', text: TYPES[s.type].name }), el('span', { class: 'chev', 'aria-hidden': 'true', text: '›' }))))) : null,
        st.stores.length < LIM.stores ? el('div', { class: 'pick-row' },
          el('input', { type: 'text', id: 's-new', maxlength: STORE_CHARS, placeholder: 'Ny butik', 'aria-label': 'Ny butik', autocomplete: 'off' }),
          el('select', { id: 's-type', class: 'type-sel', 'aria-label': 'Typ av butik' }, TYPE_IDS.map((k) => el('option', { value: k, text: `${TYPES[k].icon} ${TYPES[k].name}` }))),
          el('button', { class: 'weigh-save', 'data-act': 'snew', text: 'Lägg till' })) : null),
      sec('cats', 'Kategorier', st.hidden.length ? `${st.hidden.length} dolda` : 'Alla visas',
        el('p', { class: 'muted small', text: 'Dölj kategorier du aldrig använder. De visas inte i sökningen eller när du väljer kategori.' }),
        el('ul', { class: 'edit-list cat-list' }, CATS.filter((c) => c.id !== 'other').map((c) => el('li', {},
          el('label', { class: 'check' }, el('input', { type: 'checkbox', 'data-act': 'chide', 'data-id': c.id, checked: !st.hidden.includes(c.id) }),
            el('span', { 'aria-hidden': 'true', text: c.icon }), el('span', { text: c.name })))))),
      sec('tpls', 'Mallar', st.tpls.length ? `${st.tpls.length} st` : 'Inga',
        el('p', { class: 'muted small', text: 'Spara en lista som mall med Spara som mall längst ner i listan eller under en klar handling i Historik. Mallarna står sedan under sökfältet i varje lista.' }),
        st.tpls.length ? el('ul', { class: 'edit-list' }, st.tpls.map((t) => el('li', { class: 'name-row' },
          el('input', { type: 'text', maxlength: NAME_CHARS, value: t.name, 'aria-label': 'Mallens namn', 'data-act': 'tname', 'data-id': t.id, autocomplete: 'off' }),
          el('small', { class: 'muted nowrap', text: `${t.items.length} varor` }),
          el('button', { class: 'icon sm danger', 'data-act': 'tdel', 'data-id': t.id, 'aria-label': `Ta bort: ${t.name}`, text: '✕' })))) : null),
      sec('own', 'Egna varor', st.own.length ? `${st.own.length} st` : 'Inga',
        el('p', { class: 'muted small', text: 'Varor du skrivit själv och som inte finns i katalogen. Byt namn eller kategori, eller ta bort.' }),
        st.own.length > 10 ? el('input', { type: 'search', id: 'o-q', class: 'search', value: S.oq, placeholder: 'Sök', 'aria-label': 'Sök egna varor', autocomplete: 'off' }) : null,
        own.length ? el('ul', { class: 'edit-list' }, own.map((o) => el('li', { class: 'name-row' },
          el('input', { type: 'text', maxlength: NAME_CHARS, value: o.name, 'aria-label': 'Varans namn', 'data-act': 'oname', 'data-id': o.id, autocomplete: 'off' }),
          el('select', { class: 'cat-sel', 'data-act': 'ocat', 'data-id': o.id, 'aria-label': 'Kategori' }, CATS.map((c) => el('option', { value: c.id, selected: o.cat === c.id, text: c.icon }))),
          el('button', { class: 'icon sm danger', 'data-act': 'odel', 'data-id': o.id, 'aria-label': `Ta bort: ${o.name}`, text: '✕' })))) : null),
      sec('trash', 'Papperskorg', `${st.trash.length} listor`,
        el('p', { class: 'muted small', text: 'Listor du tar bort hamnar här.' }),
        el('button', { class: 'link', 'data-act': 'trashopen', text: `Visa papperskorgen (${st.trash.length})` }),
        el('label', { class: 'goal-row' }, el('span', { text: 'Raderas automatiskt' }),
          el('select', { 'data-act': 'trashdays', 'aria-label': 'Raderas automatiskt' }, TRASH_DAYS.map((d) => el('option', { value: d, selected: d === st.trashDays, text: d ? `Efter ${d} dagar` : 'Aldrig' })))))),
    group('app', 'Allmänt', 'Språk, data, hjälp',
      sec('lang', 'Språk', self.I18N.LANGS[self.I18N.lang()],
        el('label', { class: 'goal-row' }, el('span', { text: 'Språk' }),
          el('select', { 'data-act': 'lang', 'aria-label': 'Språk' },
            Object.entries(self.I18N.LANGS).map(([v, l]) => el('option', { value: v, selected: self.I18N.lang() === v, text: l, 'data-no-tr': '' }))))),
      sec('data', 'Data', 'Backup, import, radera',
        installed ? null : el('p', { class: 'small bk-warn', text: 'Appen är inte installerad. På iPhone kan Safari rensa datan för sidor du inte besökt på ett tag – lägg appen på hemskärmen (Dela → Lägg till på hemskärmen) och spara backup regelbundet.' }),
        el('p', { class: 'bk-status' + (old && hasData() ? ' bk-old' : '') },
          last ? `Senaste backup: ${shortDate(last)}` : 'Ingen backup sparad än',
          old && hasData() ? el('small', { text: last ? 'Mer än en månad sedan – bra idé att göra en ny.' : 'Bra idé att göra en nu.' }) : null),
        el('div', { class: 'data-actions' },
          el('button', { class: 'btn-file btn-filled', 'data-act': 'backupsave', text: 'Spara backup-fil' }),
          el('label', { class: 'btn-file' }, 'Läs in backup-fil', el('input', { type: 'file', id: 'import-file', accept: '.txt,.json', 'data-act': 'importfile' }))),
        pwdBox(),
        el('p', { class: 'import-error small', id: 'import-error', role: 'alert' }),
        el('details', { class: 'data-more', 'data-sec': 'data-more', open: setOpen.has('data-more') }, el('summary', { text: 'Fler val' }),
          el('details', { class: 'data-text' }, el('summary', { text: 'Klistra in text' }),
            el('label', { class: 'data-box' }, el('span', { class: 'small', text: 'Importera (ersätter all data)' }),
              el('textarea', { id: 'import-text', rows: 3, autocomplete: 'off', spellcheck: 'false', placeholder: 'Klistra in innehållet i en backup-fil' })),
            el('button', { class: 'link', 'data-act': 'import', text: 'Importera' })),
          el('label', { class: 'goal-row' }, el('span', { text: 'Påminn om backup' }),
            el('select', { 'data-act': 'bkremind', 'aria-label': 'Påminn om backup' },
              [['week', 'Varje vecka'], ['month', 'Varje månad'], ['off', 'Aldrig']].map(([v, l]) => el('option', { value: v, selected: st.backup.remind === v, text: l })))),
          el('button', { class: 'link pwd-own', 'data-act': 'pwdown', text: 'Välj egen kod' }),
          el('p', { class: 'muted small', text: `Använder ${mb(used)} MB av cirka ${mb(STORAGE_QUOTA)} MB` + (full ? ' – spara en backup och rensa Historik eller papperskorgen.' : '') }),
          el('p', { class: 'muted small', text: 'All data finns bara i den här webbläsaren. Läs in backup-filen på en annan enhet för att flytta den.' }),
          el('button', { class: 'link danger', 'data-act': 'wipe', text: 'Radera all data' }))),
      S.installPrompt ? el('section', { class: 'card' }, el('button', { class: 'primary', 'data-act': 'install', text: 'Installera appen' })) : null,
      appsCard(sec),
      helpCard()),
    el('p', { class: 'muted small center', text: `Shopping buddy v${self.APP_VERSION} · inga externa anrop` }),
  ];
}
function pwdBox() {
  const p = savedPassword();
  return el('div', { class: 'pwd-card' },
    el('div', { class: 'pwd-head' }, el('span', { text: '🔑 Din kod' }),
      el('button', { class: 'link', 'data-act': 'pwdshow', 'aria-pressed': S.showPwd ? 'true' : 'false', text: S.showPwd ? 'Dölj' : 'Visa' }),
      el('button', { class: 'link', 'data-act': 'pwdcopy', text: 'Kopiera' }),
      el('button', { class: 'link', 'data-act': 'pwdset', text: 'Ny kod' })),
    S.showPwd && p ? el('p', { class: 'pwd-show', 'data-no-tr': '', text: p }) : null,
    el('p', { class: 'muted small pwd-note', text: 'Backupen låses med koden. Spara den i din lösenordshanterare.' }));
}

// Butik (lager): namn, typ, ikon, gångordning med upp/ner.
export function viewStore() {
  const s = S.state.stores.find((x) => x.id === S.storeEdit); if (!s) { S.storeEdit = null; return viewSettings(); }
  const order = storeOrder(s).filter((c) => !S.state.hidden.includes(c));
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' }, el('button', { class: 'icon', 'data-act': 'sclose', 'aria-label': 'Stäng', text: '✕' }),
      el('h1', { class: 'add-title', 'data-no-tr': '', text: s.name })),
    el('label', { class: 'field' }, el('span', { text: 'Namn' }), el('input', { type: 'text', maxlength: STORE_CHARS, value: s.name, 'data-act': 'sname', autocomplete: 'off' })),
    el('label', { class: 'field' }, el('span', { text: 'Typ' }), el('select', { 'data-act': 'stype' }, TYPE_IDS.map((k) => el('option', { value: k, selected: s.type === k, text: `${TYPES[k].icon} ${TYPES[k].name}` })))),
    el('h2', { class: 'sub-h', id: 'sicon-h', text: 'Ikon' }),
    el('div', { class: 'icon-pick', role: 'group', 'aria-labelledby': 'sicon-h' },
      [...new Set([...STORE_ICONS, s.icon])].map((ic) => el('button', { class: 'icon-opt' + (s.icon === ic ? ' on' : ''), 'data-act': 'siconpick', 'data-id': ic, 'aria-pressed': String(s.icon === ic), 'aria-label': ic, 'data-no-tr': '', text: ic })),
      el('label', { class: 'icon-own' }, el('span', { class: 'small', text: 'Egen' }), el('input', { type: 'text', maxlength: 4, value: STORE_ICONS.includes(s.icon) ? '' : s.icon, 'data-act': 'sicon', autocomplete: 'off', class: 'icon-in', 'aria-label': 'Egen ikon (emoji)' }))),
    el('h2', { class: 'sub-h', id: 'scolor-h', text: 'Färg' }),
    el('div', { class: 'color-pick', role: 'group', 'aria-labelledby': 'scolor-h' },
      el('button', { class: 'swatch t-' + s.type + (!s.color ? ' on' : ''), 'data-act': 'scolor', 'data-id': '', 'aria-pressed': String(!s.color), 'aria-label': 'Typens färg', title: 'Typens färg' }, el('span', { 'aria-hidden': 'true', text: 'A' })),
      COLOR_IDS.map((c) => el('button', { class: 'swatch c-' + c + (s.color === c ? ' on' : ''), 'data-act': 'scolor', 'data-id': c, 'aria-pressed': String(s.color === c), 'aria-label': COLORS[c], title: COLORS[c] }))),
    el('h2', { class: 'sub-h', text: 'Gångordning' }),
    el('p', { class: 'muted small', text: 'Dra i ⠿ eller använd pilarna för att ordna kategorierna i den ordning du går genom butiken.' }),
    el('ol', { class: 'order-list', id: 'order-list' }, order.map((c, i) => el('li', { class: 'order-li', 'data-id': c },
      el('span', { class: 'drag-h', 'aria-hidden': 'true', title: 'Dra', text: '⠿' }),
      el('span', { class: 'order-n', text: String(i + 1) }), el('span', { 'aria-hidden': 'true', text: catById(c).icon }), el('span', { class: 'order-name', text: catById(c).name }),
      el('button', { class: 'icon sm', 'data-act': 'sup', 'data-id': c, disabled: i === 0, 'aria-label': `Flytta upp ${catById(c).name}`, text: '↑' }),
      el('button', { class: 'icon sm', 'data-act': 'sdown', 'data-id': c, disabled: i === order.length - 1, 'aria-label': `Flytta ner ${catById(c).name}`, text: '↓' })))),
    el('div', { class: 'row-actions' }, el('button', { class: 'link', 'data-act': 'sreset', disabled: !s.order, text: 'Standardordning' }),
      el('button', { class: 'link danger', 'data-act': 'sdel', text: 'Ta bort butiken' })));
}
