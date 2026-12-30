# Απόφαση: Δίγλωσσο static site (ελληνικά + αγγλικά)

> **Superseded (2026-12-30) από το [`greek-first.md`](greek-first.md).** Η
> αγγλική έκδοση ολοκληρώθηκε και αρχειοθετήθηκε στο tag
> `en-edition-2026-12-30`· το default static build είναι πλέον μόνο ελληνικά
> και τα αγγλικά επανέρχονται με `EN_EDITION=1`. Το παρακάτω κείμενο μένει ως
> ιστορικό.

_2026-12-30. Αντικαθιστά το `greek-only-interactive-content.md`. Αφορμή: το
interactive laptop tutorial γίνεται static site στο GitHub Pages, με δικό του
subdomain (`laptop.haroldpoi.dev`)._

## Απόφαση

- **URLs:** τα ελληνικά μένουν στη ρίζα (`/...`), τα αγγλικά στο `/en/...`.
  Κάθε σελίδα prerender-άρεται στατικά και στις δύο γλώσσες.
- **Θεωρία:** ελληνικά markdown στο `content/md/**` (αμετάβλητα)· αγγλικά
  αντίστοιχα στο `content/en/md/<ίδιο path>`. Οι αγγλικοί τίτλοι ζουν σε
  fragments στο `content/en/titles/*.json` (course/chapter/section titles ανά ID
  και chapter index), που ενώνονται στο build.
- **Μαθήματα:** τα seeds μένουν η ελληνική πηγή. Τα αγγλικά κείμενα του
  `config` (instructions/prompt/hint/cards/apps labels κ.λπ.) ζουν σε override
  αρχεία `src/lib/content/lessons/en/<lessonId>.json` με flat paths
  (`cards[0].body`, `apps[1].label`). Τίτλοι/περιγραφές μαθημάτων συνεχίζουν να
  χρησιμοποιούν `messages/{el,en}.json`.
- **UI copy μέσα σε components** (προσομοιωτές/apps): `localize(el, en)` από
  `src/lib/i18n/ui.ts`, δίγλωσσο inline, χωρίς να χρειάζεται να αλλάξει το
  paraglide message schema.
- **Untranslated fallback:** ό,τι δεν έχει μεταφραστεί δεν εμφανίζεται στον
  αγγλικό κατάλογο. Απευθείας σύνδεσμος δείχνει «Not translated yet» και
  κουμπί «Open in Greek» — ποτέ ελληνικό σώμα σαν να είναι αγγλικά.
- **Ελληνικά-μόνο δεδομένα:** όπου αναφέρονται ελληνικές υπηρεσίες (gov.gr,
  TaxisNet, ΑΑΔΕ, ΕΛΤΑ κ.λπ.) διατηρούνται ως ονόματα/παραπομπές με σύντομο
  αγγλικό context· αν κάτι δεν μεταφραστεί, ισχύει το fallback.
- **Πρόοδος:** μόνο `localStorage` (ίδια σταθερά lesson/module/section IDs).
- Τα παλιά UI chrome keys (`messages/{el,en}.json`) παραμένουν και επεκτείνονται
  για νέα μηνύματα (π.χ. fallback).

## Κατάσταση (2026-12-30)

Ολοκληρωμένη η μετάφραση της εφαρμογής: **91/91** ενότητες θεωρίας
(`content/en/md/**` + 19 title shards), **20/20** modules και **256/256**
ενεργά μαθήματα (172 αρχεία overlays στο `src/lib/content/lessons/en/`· τα
υπόλοιπα 84 δεν έχουν ελληνικά στο config), όλο το UI/simulator copy μέσω
`localize(el, en)` και `messages/en.json`, και δίγλωσσα offline fallbacks
`/offline` + `/en/offline`. Τα legacy ΚΑΠΗ decks έχουν αγγλικά αντίστοιχα στο
`static/kapi/en/`. Το `bun run check:static-locales` περνά χωρίς notices και
το static build βγάζει 385 ελληνικές + 373 αγγλικές σελίδες.
