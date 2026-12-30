# Απόφαση: Δίγλωσσο static site (ελληνικά + αγγλικά)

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
