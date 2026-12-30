# Απόφαση: Greek-first static site, αγγλικά παγωμένα πίσω από flag

_2026-12-30. Αντικαθιστά το [`bilingual-content.md`](bilingual-content.md). Η
αγγλική έκδοση αρχειοθετήθηκε στο git tag `en-edition-2026-12-30`._

## Απόφαση

- **Ελληνικά πρώτα:** το default static build (`bun run build:static`) παράγει
  μόνο ελληνικές σελίδες. Δεν υπάρχουν `/en/`, `/kapi/en/`, `/content/en/` ή
  σύνδεσμοι προς αυτά στο `static-site/`, ο διακόπτης γλώσσας δεν εμφανίζεται,
  και τα αγγλικά lesson overlays δεν μπαίνουν στο client bundle.
- **Τίποτα δεν διαγράφεται:** `content/en/**`,
  `src/lib/content/lessons/en/*.json`, `messages/en.json`, `static/kapi/en/` και
  οι υπάρχουσες κλήσεις `localize(el, en)` μένουν στη θέση τους, παγωμένα.
- **Επαναφορά με ένα flag:** `EN_EDITION=1 bun run build:static` ξαναφτιάχνει
  την αγγλική έκδοση (routes, offline `/en/offline`, toggle, KAPI decks,
  content/en). Το flag αφορά και το define `__EN_EDITION__` στο Vite.
- **Νέο ελληνικό περιεχόμενο χωρίς αγγλικά:**
  - Στο `messages/el.json` προστίθεται το key· το `messages/en.json` δεν είναι
    υποχρεωτικό.
  - Νέο lesson/θεωρία γράφεται μόνο στα ελληνικά.
  - Το `localize(el, en)` δέχεται πλέον προαιρετικό `en`: `localize('Αποθήκευση')`
    δουλεύει και μένει έτοιμο για μελλοντική μετάφραση.
- **Έλεγχοι:** το `bun run test:static-ids` ελέγχει μόνο τα stable IDs.
  Ο έλεγχος αγγλικών (`englishContent.test.ts`, parity `el ↔ en`, toggle,
  `e2e/english.test.ts`, `check:static-locales`) τρέχει μόνο με το χέρι μέσω
  `bun run test:english` (με `EN_EDITION=1`).
- **Static build gate:** το `bun run check:greek-static` αποτυγχάνει αν
  εμφανιστούν αγγλικά directories/links ή overlay keys (`redFlags[1]`) στο
  default `static-site/`. Το GitHub Pages workflow το τρέχει πριν το deploy.

## Γιατί

Το κοινό, τα screenshots, οι προσομοιωτές και τα ονόματα υπηρεσιών είναι
ελληνικά (gov.gr, TaxisNet, ΔΕΗ, ΕΛΤΑ). Η συντήρηση 373 αγγλικών σελίδων χωρίς
αντίστοιχο κοινό μπλοκάρει τις ελληνικές αλλαγές και προσθέτει βάρος στο
bundle. Το flag δίνει ελευθερία στις ελληνικές αλλαγές χωρίς να χαθεί η
δυνατότητα επαναφοράς ή μελλοντικής πολυγλωσσίας.

## Αρχιτεκτονική-στόχος για αργότερα

Η γλώσσα και η χώρα είναι διαφορετικά πράγματα: ένα μάθημα για gov.gr έχει
νόημα για την Ελλάδα, όχι απλώς για τα ελληνικά. Πριν προστεθεί δεύτερη γλώσσα
με πραγματικό κοινό:

1. **Locale registry** (`src/lib/i18n/locales.ts`) με `code`, `bcp47`, `dir`,
   `name`, `status: draft | public` για routes, toggle, prerender και offline.
2. **Διαχωρισμός επιπέδων:**
   - UI chrome: `messages/<locale>.json`.
   - Δομή μαθήματος: `content/lessons/<id>/lesson.ts` (τύπος, σωστές απαντήσεις,
     stable IDs, `regions`).
   - Κείμενο μαθήματος: `content/lessons/<id>/<locale>.json`, με κλειδιά από
     stable IDs και όχι θέσεις (`cards[1].body`).
   - Θεωρία: `content/<locale>/md/**`.
   - Simulator chrome: `simulators/<app>/<locale>.json`· σενάρια:
     `simulators/packs/<region>/`.
   - Media: `media.json` ανά locale/region, χωρίς κείμενο μέσα στην εικόνα όπου
     γίνεται.
3. **AI pipeline:** `extract → translate → validate → review`, με `sourceHash`,
   `status: ai | reviewed | stale`, glossary ανά locale και ανθρώπινο έλεγχο σε
   απάτες, τράπεζες, υγεία και κρατικές υπηρεσίες.
4. **Σταδιακά:** πρώτα ευκολότερα νέα ελληνικά μαθήματα (stable IDs ανά
   card/option/app, δοκιμή ενός φακέλου ανά μάθημα), μετά δεύτερη γλώσσα μόνο
   με φυσικό ομιλητή/συνεργάτη και πιλοτικό module, και αργότερα region packs
   για άλλη χώρα.

**Δεν κάνουμε τώρα:** CMS, translation platform, RTL, μαζική μετακίνηση seeds ή
αρχείων σε `locales/`. Πριν από συνεργασία/έκδοση στο εξωτερικό καταγράφονται
τα δικαιώματα κειμένων/εικόνων και χωριστή άδεια κώδικα–περιεχομένου.
