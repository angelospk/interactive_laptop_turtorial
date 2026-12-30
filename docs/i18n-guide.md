# Οδηγός: προσθήκη i18n keys για νέο module ή μάθημα

Κάθε module και lesson εμφανίζει τίτλο/περιγραφή μέσω **paraglide** i18n keys. Αν
ένα key λείπει, η εφαρμογή δείχνει το raw key (π.χ. `android_title`) αντί για
κείμενο. Αυτός ο οδηγός δείχνει τη ροή end-to-end, με πραγματικό παράδειγμα το
Android module.

## Αρχεία που αλλάζουν

| Αρχείο                                 | Ρόλος                                             |
| -------------------------------------- | ------------------------------------------------- |
| `messages/el.json`                     | Ελληνικά (**πρωτεύον**, σελίδες στη ρίζα `/`)     |
| `messages/en.json`                     | Αγγλικά (**παγωμένα**, μόνο με `EN_EDITION=1`)    |
| `src/lib/db/seeds/modules.ts`          | Το module δηλώνει `titleKey` / `descriptionKey`   |
| `src/lib/db/seeds/<module>-lessons.ts` | Κάθε lesson δηλώνει `titleKey` / `descriptionKey` |

> Το `src/lib/paraglide/` είναι **generated** (gitignored) — δεν το πειράζεις με το χέρι.

## Σύμβαση ονοματοδοσίας keys

```
<moduleId>_title            π.χ. android_title
<moduleId>_description      π.χ. android_description
<moduleId>_lesson<N>_title  π.χ. android_lesson1_title
<moduleId>_lesson<N>_desc   π.χ. android_lesson1_desc
```

Κανόνες (τους ελέγχει το `schema.test.ts`):

- Τα keys είναι **χωρίς κενά** και το title-key περιέχει `title`, το desc-key `desc`.
- Εξαίρεση: τα `reading` lessons χρησιμοποιούν literal τίτλους από το manifest — δεν
  ακολουθούν τη σύμβαση key (φιλτράρονται στο test).

## Βήματα

**1. Πρόσθεσε τα keys στο `messages/el.json`** (ελληνικά πρώτα· το `en.json` είναι παγωμένο):

```jsonc
// messages/el.json
"android_title": "Κινητό Android [BETA]",
"android_description": "Μάθε να χρησιμοποιείς το κινητό σου Android …",
"android_lesson1_title": "1. Άνοιξε μια εφαρμογή",
"android_lesson1_desc": "Εξάσκηση: βρες και πάτησε το σωστό εικονίδιο …",
```

Αν ενεργοποιήσεις την αγγλική έκδοση (`EN_EDITION=1`), πρόσθεσε και το ίδιο key
στο `messages/en.json`· αλλιώς το `bun run test:english` θα το επισημάνει.

**2. Δήλωσε τα keys στο seed** (`modules.ts` + το `<module>-lessons.ts`):

```ts
{ id: 'android', titleKey: 'android_title', descriptionKey: 'android_description', iconName: 'Smartphone', enabled: true }
```

**3. Compile τα paraglide messages** (αλλιώς το `m.<key>` δεν υπάρχει ακόμα):

```bash
bunx @inlang/paraglide-js compile --project ./project.inlang --outdir ./src/lib/paraglide --strategy url baseLocale
```

Το `bun run dev` / `bun run build` κάνει το ίδιο αυτόματα.

**4. (Προαιρετικό) Χρήση στο UI** — για hardcoded strings σε components:

```svelte
import * as m from '$lib/paraglide/messages.js'; …
{m.android_title()}
```

**5. Επαλήθευση**:

```bash
bun run check       # svelte-check — resolve-άρει τα m.<key>
bun run test        # schema.test ελέγχει key-format + validΤypes
```

## Αγγλική έκδοση (παγωμένη, `EN_EDITION=1`)

Το site είναι **Greek-first**: από default χτίζεται μόνο στα ελληνικά, ο διακόπτης
γλώσσας κρύβεται και τα `/en/` δεν παράγονται. Τα αγγλικά αρχεία μένουν στη θέση
τους παγωμένα· με `EN_EDITION=1 bun run build:static` επανέρχονται. Για νέο
ελληνικό περιεχόμενο δεν χρειάζεται να προσθέσεις αγγλικά.

Όταν συντηρείς την αγγλική έκδοση, η γλώσσα βγαίνει μόνο από το URL. Ό,τι δεν έχει μεταφραστεί λείπει από τις αγγλικές λίστες, και το απευθείας link του δείχνει «Not translated yet» με κουμπί για την ελληνική σελίδα.

- **Θεωρία**: `content/en/md/<ίδιο path>` **και** τίτλος σε `content/en/titles/*.json`. Χρειάζονται και τα δύο.
- **Μάθημα**: `src/lib/content/lessons/en/<lessonId>.json`, π.χ. `{ "cards[0].redFlags[1]": "..." }`.
  Μάθημα χωρίς ελληνικά στο `config` δεν χρειάζεται αρχείο.
- **Links**: `resolve` από `$lib/i18n/paths`, όχι από `$app/paths` (το ελέγχει το ESLint).
- **Έλεγχος (ελληνικά)**: `bun run test:static-ids`, `bun run build:static`, `bun run check:greek-static`.
- **Έλεγχος (αγγλικά, με το χέρι)**: `bun run test:english`.

## Παγίδες

- **Ξέχασες το `en.json`** → δεν πειράζει στο default build· μόνο το `EN_EDITION=1` / `bun run test:english` το ελέγχει.
- **Δεν έκανες compile** → svelte-check λέει «Property '…' does not exist on messages».
- **Νέο lessonType** → πρόσθεσέ το και στο `validTypes` set του `schema.test.ts`.
- **Το UI δείχνει το raw key** → το module/lesson δεν έχει seed-αριστεί στη βάση
  (τρέξε το seed· δες README §Database — provisioning με `db:push`).
