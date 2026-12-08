# Datamodell – Shopping buddy

All data ligger i `localStorage` under `sb.data` som JSON. Den valideras med `validate()` i `store.js` vid varje inläsning och import: ogiltiga delar hoppas över, inget kraschar. Ändras modellen ska `validate()`, `EXPORT_SCHEMA`/`EXPORT_EXAMPLE` (i `store.js`) och den här filen ändras tillsammans.

Gemensamt: id är `A–Z a–z 0–9 _ -`, högst 40 tecken (inte `__proto__`, `constructor`, `prototype`). Datum `ÅÅÅÅ-MM-DD` (2000–2100). Text rensas från styrtecken och kapas vid sin maxlängd. Tomma värden sparas inte.

Kategori-id (fast lista, ikon och namn i `CATS` i `store.js`): `produce` Frukt & grönt, `bread` Bröd, `dairy` Mejeri, `meat` Kött & fisk, `deli` Chark, `pantry` Skafferi, `frozen` Fryst, `drinks` Dryck, `snacks` Godis & snacks, `hygiene` Hygien, `cleaning` Städ & tvätt, `kids` Barn, `pets` Djur, `clothes` Kläder, `shoes` Skor, `home` Hem, `pharmacy` Apotek, `other` Övrigt.

## Toppnivå
| Nyckel | Typ | Beskrivning |
|---|---|---|
| `version` | tal | `1` |
| `stores` | lista, ≤ 50 | Butiker: `{ id, name ≤ 40, type: food \| clothes \| pharmacy \| diy \| other, icon ≤ 4 tecken, color?: green \| blue \| red \| amber \| purple \| teal \| pink \| brown, order?: [kategori-id] }`. `color` = butikens egen färg på listkorten (annars typens färg); okänd färg tas bort. `order` = gångordning; kategorier som saknas läggs till efter typens standardordning. |
| `lists` | lista | Inköpslistor (se nedan). Högst 500 aktiva och 5 000 klara – över taket rensas de äldsta klara. |
| `own` | lista, ≤ 2 000 | Egna varor: `{ id, name ≤ 60, cat }`. Namnet är unikt (utan hänsyn till skiftläge och accenter). Vinner över katalogen vid samma namn. |
| `tpls` | lista, ≤ 100 | Mallar: `{ id, name ≤ 60, items: [{ name, cat, n?, unit?, note? }] (≤ 200) }`. |
| `hidden` | lista | Dolda kategori-id (inte `other`). |
| `trash` | lista, ≤ 500 | Papperskorg: borttagna listor, samma form som listor plus `del` (borttagen datum). Id får inte finnas bland `lists`. |
| `trashDays` | 7 \| 30 \| 90 \| 0 | Dagar i papperskorgen innan listan raderas vid start (0 = aldrig, standard 30). |
| `last` | id, valfritt | Senast öppnade aktiva lista (fliken Handla). |
| `backup` | objekt | `{ remind: "week" \| "month" \| "off", last?: datum, asked?: datum }`. |

## Lista (`lists[]`)
| Nyckel | Beskrivning |
|---|---|
| `id` | Listans id. |
| `name ≤ 60` | Namn, krävs. Utan namn får en ny lista butikens namn. |
| `store?` | Butik-id. Okänd butik → tas bort. |
| `date?` | Datum listan gäller. |
| `c`, `u` | Skapad och senast ändrad (`u ≥ c`). |
| `x?` | Klar datum: listan ligger i Historik. |
| `items` | ≤ 200 varor: `{ id, name ≤ 60, cat, n?: antal > 0 (≤ 100 000), unit?: st \| g \| kg \| l \| dl \| förp (bara med n), note? ≤ 80, p?: pris för raden i öre (heltal 1–10 000 000, 2026-12-08), done?: 1, ref?: katalog-id }`. Okänd kategori → `other`, okänd `ref` → tas bort. |

Köphistoriken för förslagen räknas fram ur klara listor (avbockade varor), inget extra lagras.

## Varukatalog
`data/items.js` (vanligt skript, ingen lagring): `self.ITEMS = [{ id, sv, en, cat, words? }]`, ca 380 generiska varor. `id` = svenska namnet utan å/ä/ö med bindestreck; `ref` i en vara pekar hit och ger det engelska namnet.

## Lagring
- `sb.data`: hela datan. Skrivs vid varje ändring.
- `sb.pwd`: backup-koden (bara på enheten, aldrig i `sb.data` eller backup-filen). `sb.lang`: språk. `sb.install`: installera-raden.
- Oläsbar data skrivs aldrig över: den sparas under `sb.data.broken`.

## Exempel
```json
{ "version": 1,
  "stores": [{ "id": "s1", "name": "Coop", "type": "food", "icon": "🛒", "color": "green", "order": ["bread", "produce"] }],
  "lists": [{ "id": "l1", "name": "Coop", "store": "s1", "date": "2026-11-29", "c": "2026-11-28", "u": "2026-11-28",
    "items": [{ "id": "i1", "name": "Mjölk", "cat": "dairy", "n": 2, "ref": "mjolk" }, { "id": "i2", "name": "Bröd", "cat": "bread", "p": 3290, "done": 1 }] }],
  "own": [{ "id": "o1", "name": "Kardemumma hel", "cat": "pantry" }],
  "tpls": [{ "id": "t1", "name": "Tacokväll", "items": [{ "name": "Tortillabröd", "cat": "bread" }, { "name": "Köttfärs", "cat": "meat", "n": 500, "unit": "g" }] }],
  "hidden": ["pets"], "backup": { "remind": "month" } }
```
