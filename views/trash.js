// Papperskorg (lager i Inställningar): borttagna listor, återställ eller radera.
import { purgeDate } from '../store.js';
import { S, el, shortDate } from '../ui.js';

export function viewTrash() {
  const all = [...S.state.trash].reverse(), days = S.state.trashDays;
  return el('section', { class: 'card layer' },
    el('div', { class: 'add-top' },
      el('button', { class: 'icon', 'data-act': 'trashclose', 'aria-label': 'Stäng', text: '✕' }),
      el('h1', { class: 'add-title', text: `Papperskorg (${all.length})` })),
    el('p', { class: 'muted small', text: days ? `Listor raderas ${days} dagar efter att de tagits bort.` : 'Listor raderas aldrig automatiskt.' }),
    all.length ? el('ul', { class: 'edit-list' }, all.map((l) => el('li', { class: 'trash-li' },
      el('div', { class: 'list-main' }, el('span', { class: 'list-name', 'data-no-tr': '', text: l.name }),
        el('small', { class: 'muted', text: `${l.items.length} varor · borttagen ${shortDate(l.del)}` + (days ? ` · raderas ${shortDate(purgeDate(S.state, l))}` : '') })),
      el('button', { class: 'link', 'data-act': 'trest', 'data-id': l.id, text: 'Återställ' }),
      el('button', { class: 'link danger', 'data-act': 'tpurge', 'data-id': l.id, text: 'Radera' })))) : el('p', { class: 'muted', text: 'Papperskorgen är tom.' }),
    all.length ? el('div', { class: 'row-actions' }, el('button', { class: 'link danger', 'data-act': 'tempty', text: 'Töm papperskorgen' })) : null);
}
