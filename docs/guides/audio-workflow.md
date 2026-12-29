# Ήχος Οδηγών: πώς φτιάχνεται και πώς μπαίνει

Ο Οδηγός παίζει **ένα αρχείο mp3 για κάθε `## id`** των scripts
(`docs/guides/*.script.md`). Δεν υπάρχει μία μεγάλη ηχογράφηση που κόβεται μετά.

## Ο κανόνας: ένα `## id` = ένα mp3

- Κάθε `## id` σε script είναι ένα clip, και το id είναι το όνομα του αρχείου:
  `## module5.step.tabs` → `static/audio/guides/module5.step.tabs.mp3`.
- Το όνομα πρέπει να είναι **ακριβώς** το id, μαζί με τις τελείες και τις παύλες, και με
  κατάληξη `.mp3`. Όχι κενά, όχι κεφαλαία, όχι αρίθμηση μπροστά.
- Τα ids δεν αλλάζουν. Αν αλλάξει το κείμενο ενός clip, ξαναβγάζετε μόνο αυτό το mp3 με
  το ίδιο όνομα.
- **Μην κάνετε μία συνεχόμενη ηχογράφηση.** Ο Οδηγός δεν κόβει αρχεία, και δεν ξέρει πού
  τελειώνει το ένα clip και πού αρχίζει το άλλο. Βγάζετε κάθε clip χωριστά, οπότε δεν
  χρειάζεται κόψιμο σε πρόγραμμα επεξεργασίας ήχου.
- **Ποτέ ψεύτικο ή σιωπηλό mp3.** Αν λείπει αρχείο, ο Οδηγός δουλεύει κανονικά μόνο με
  λεζάντες. Ένα άδειο ή μη-έγκυρο αρχείο είναι χειρότερο από το να λείπει.

## Γρήγορος έλεγχος

```bash
bun run scripts/check-guide-audio.ts
```

Δείχνει ποια clips που παίζει ο Οδηγός λείπουν, ποια είναι άδεια, και ποια αρχεία έχουν
όνομα που δεν αντιστοιχεί σε κανένα `## id` (συνήθως τυπογραφικό λάθος). Βγαίνει με κωδικό
1 όσο λείπει έστω ένα clip που παίζει ο Οδηγός.

## Αυτόματο pipeline: `scripts/generate-guide-audio.ts`

Το script διαβάζει τα scripts με τον ίδιο parser που χρησιμοποιεί και ο Οδηγός
(`parseScript`), παράγει τη λίστα των clips και μιλάει απευθείας στο ElevenLabs TTS REST
API. Είναι **dry-run από προεπιλογή**: δεν στέλνει κανένα αίτημα και δεν ξοδεύει credits
χωρίς `--execute`.

### Τι χρειάζεται (και τι λείπει σήμερα)

- `ELEVENLABS_API_KEY`: υπάρχει στο vault ως `acct elevenlabs/main`
  (`ELEVENLABS_API_KEY`), αλλά **δεν** είναι σε env του shell. Τρέχουμε πάντα μέσα από
  `acct run elevenlabs/main -- ...`, ώστε το κλειδί να ζει μόνο στο child process και να
  μη τυπώνεται ποτέ.
- `ELEVENLABS_VOICE_ID` (ή `--voice-id`): **δεν είναι αποθηκευμένο πουθενά**. Πρέπει να
  διαλέξει ο Angelos μια ελληνική φωνή στο ElevenLabs UI → Voices → voice ID. Μπορεί να
  το βάλει ως πεδίο `ELEVENLABS_VOICE_ID` στο vault item `elevenlabs/main` ή να το δώσει
  με `--voice-id`.
- `model_id`: τα scripts υποθέτουν **Eleven v4** (`eleven_v4`) με audio tags. Το ποιο
  μοντέλο/φωνή ελληνικών και tags ισχύει **επιβεβαιώνεται στο ElevenLabs UI** πριν το
  generation· override με `--model-id` ή `ELEVENLABS_MODEL_ID`.
- `output_format`: προεπιλογή `mp3_44100_128` (override με `--output-format` ή
  `ELEVENLABS_OUTPUT_FORMAT`).
- Το κλειδί του vault αναγνωρίζεται από το API αλλά του λείπουν τα `user_read` και
  `voices_read` (βλ. `docs/audits/audio-pipeline-2026-12-29.md`): δεν μπορούμε να δούμε
  quota/συνδρομή/λίστα φωνών. Αν το `text_to_speech` δεν επιτρέπεται, το generation θα
  επιστρέψει 401/403.

Έλεγχος παρουσίας κλειδιού χωρίς εκτύπωση τιμής:

```bash
acct ls elevenlabs
acct run elevenlabs/main -- sh -c 'test -n "$ELEVENLABS_API_KEY" && echo "ELEVENLABS_API_KEY present" || echo missing'
```

(Για λίστα φωνών χρειάζεται κλειδί με `voices_read`, π.χ. στο UI ή με νέο scoped κλειδί:
`acct run elevenlabs/main -- sh -c 'curl -s -H "xi-api-key: $ELEVENLABS_API_KEY" https://api.elevenlabs.io/v1/voices'` — τυπώνει μόνο δημόσια ids/ονόματα φωνών.)

### Έλεγχος, λίστες, αντίγραφο κειμένου

```bash
# Όλα τα clips: char counts, played/optional/hint/idle, κατάσταση mp3
bun run scripts/generate-guide-audio.ts --list

# Μόνο όσα παίζει ο Οδηγός και τους λείπει έγκυρο mp3
bun run scripts/generate-guide-audio.ts --missing

# Μηχανικά αναγνώσιμο JSON (text με tags, caption, sha256, filename, flags)
bun run scripts/generate-guide-audio.ts --missing --json --out docs/audits/audio-missing.json

# Ακριβές κείμενο + tags για ένα clip (για paste στο UI ή έλεγχο)
bun run scripts/generate-guide-audio.ts --clip module5.step.tabs

# Hashes όλων των κειμένων (για να δει κανείς τι άλλαξε σε σχέση με manifest)
bun run scripts/generate-guide-audio.ts --hash
```

Το `--clip` αρνείται άγνωστα ids με κωδικό 2. Το `--list`, `--missing`, `--json`,
`--clip` και `--hash` είναι read-only.

### Dry run (δεν ξοδεύει credits)

```bash
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --generate --missing
```

Τυπώνει πόσα clips και πόσοι χαρακτήρες θα σταλούν, το endpoint, το model/voice και κάθε
αρχείο που θα γραφτεί. Χωρίς `--execute` δεν γίνεται κανένα HTTP αίτημα. Το
`--generate` χωρίς `--missing`/`--include-optional` επιλέγει όλα τα played clips που
λείπουν· με `--missing` μόνο όσα λείπει το mp3 τους· με `--include-optional` και τα
hint/idle (δεν παίζουν σήμερα).

### Generation

**Όλα όσα λείπουν (τα played clips):**

```bash
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts \
  --generate --execute --missing --voice-id <VOICE_ID>
# ή, αν το voice id είναι στο env/vault ως ELEVENLABS_VOICE_ID, χωρίς --voice-id
```

**Ένα clip (π.χ. άλλαξε το κείμενο ή διορθώνεται μια φωνή):**

```bash
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts \
  --clip module5.step.tabs --generate --execute --voice-id <VOICE_ID> --force
```

Χωρίς `--force` τα clips που έχουν ήδη έγκυρο mp3 προσπερνιούνται. Για regenerate όλων των
played clips: `--generate --execute --force` (προαιρετικά `--include-optional`).
Σταματάει αν ένα mp3 είναι ήδη στο δίσκο και δεν έχει `--force`, ώστε να μη χαλάσει
δουλειά που έγινε στο UI. Υποστηρίζει `--concurrency <1-8>` (default 2) και `--retries
<0-10>` (default 3), με exponential backoff και `Retry-After` σε 429/5xx.

Πώς μιλάει στο ElevenLabs (αυτό κάνει το script):

```
POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128
Headers:
  xi-api-key: $ELEVENLABS_API_KEY
  Content-Type: application/json
  Accept: audio/mpeg
Body:
{
  "text": "<ακριβές κείμενο του ## id, μαζί με τα [audio tags]>",
  "model_id": "eleven_v4",
  "voice_settings": { "stability": 0.5, "similarity_boost": 0.75 }
}
Απάντηση: audio/mpeg binary
```

Το `voice_id` μπαίνει URL-encoded στο path· το `model_id`/`output_format` είναι
ρυθμίσιμα. Το script ελέγχει ότι η απάντηση είναι μη κενή και αρχίζει με `ID3` ή έγκυρο
MPEG frame sync (τουλάχιστον 128 bytes), γράφει πρώτα σε προσωρινό αρχείο στον ίδιο φάκελο
και μετά κάνει atomic rename σε `static/audio/guides/<id>.mp3`. Ένα αποτυχημένο clip δεν
αφήνει μισό αρχείο πίσω και τα υπόλοιπα συνεχίζουν· στο τέλος τυπώνει ποια απέτυχαν και
βγαίνει με κωδικό 1.

### Manifest και ξεπερασμένα clips

Όταν το `--generate --execute` γράψει έστω ένα clip (ή με ρητό `--write-manifest`),
ενημερώνει το `static/audio/guides/manifest.json`: για κάθε clip κρατάει
`sha256(text)` του κειμένου **με** τα tags, `sha256(caption)`, μήκη και `generatedAt`.
Το `--list`/`--missing --json` δείχνουν `outdated` όταν το τρέχον κείμενο του script έχει
άλλο hash από αυτό με το οποίο βγήκε το mp3, και `unverified` όταν υπάρχει mp3 αλλά όχι
καταχώριση στον manifest.

Το `--write-manifest` (χωρίς `--generate`) γράφει baseline για τα **υπάρχοντα έγκυρα**
mp3 με το τρέχον hash του script. Τρέξ' το μόνο αφού επιβεβαιώσεις ότι αυτά τα mp3
βγήκαν από το σημερινό κείμενο — αλλιώς σημειώνει ψευδώς ως εντάξει κάτι παλιό. Ο
manifest δεν χρειάζεται να γίνει commit τώρα (δεν υπάρχει ακόμα κανένα mp3).

### Επαλήθευση μετά το generation

```bash
bun run scripts/check-guide-audio.ts          # πρέπει να βγει με 0
bun run scripts/generate-guide-audio.ts --missing   # πρέπει να λέει 0 missing
bun run scripts/generate-guide-audio.ts --list | tail -5  # outdated/unverified
bun run dev   # άκου τουλάχιστον ένα clip σε έναν Οδηγό, με έλεγχο λεζάντας/«Ξανά»
```

Μετά κάνε commit τα mp3, τον manifest (αν γράφτηκε) και όποια αλλαγή στο script:

```bash
git add static/audio/guides/*.mp3 static/audio/guides/manifest.json docs/guides/*.script.md
git commit -m "Add guide narration audio"
```

## Χειροκίνητα μέσα από τη σελίδα του ElevenLabs

Αν δεν θέλεις API, το ίδιο αποτέλεσμα βγαίνει από το UI:

1. Ανοίγεις το script (`docs/guides/common.script.md` ή `docs/guides/module5.script.md`).
2. Για κάθε `## id` παίρνεις **μόνο** το κείμενο κάτω από τον τίτλο, μέχρι το επόμενο
   `##`, ή το ακριβές prompt από `--clip <id>`. Τις γραμμές που ξεκινούν με `>` δεν τις
   αντιγράφεις· είναι σημειώσεις.
3. Το επικολλάτε στο εργαλείο φωνής με το μοντέλο/φωνή που επιβεβαιώσατε ότι
   υποστηρίζει ελληνικά και audio tags. Αν το μοντέλο εκφωνεί τα `[tags]`, διαλέξτε άλλο
   μοντέλο ή σβήστε τα εκεί, όχι στο script.
4. Κατεβάζετε το mp3 και το μετονομάζετε σε `<id>.mp3`.
5. Το βάζετε στον φάκελο `static/audio/guides/` (αν δεν υπάρχει, τον φτιάχνετε).
6. Τρέχετε `bun run scripts/check-guide-audio.ts` και, αν θέλετε manifest,
   `bun run scripts/generate-guide-audio.ts --write-manifest` αφού επιβεβαιώσετε τα
   αντιστοιχούν στο σημερινό κείμενο.
7. Ανοίγετε τον Οδηγό (`bun run dev`) και τον ακούτε μία φορά.
8. Κάνετε commit τα mp3 μαζί με όποια αλλαγή κειμένου έγινε στο script.

Δεν χρειάζεται import, λίστα ή ρύθμιση στον κώδικα. Ο Οδηγός ζητά το
`/audio/guides/<id>.mp3` τη στιγμή που χρειάζεται το clip. Αν το αρχείο είναι στον
φάκελο με το σωστό όνομα, παίζει.

Χρησιμοποιείτε μία φωνή και τις ίδιες ρυθμίσεις για όλα τα clips, ώστε να ακούγεται σαν
ένας άνθρωπος από την αρχή ως το τέλος.

## Ποια clips παίζουν

Σειρά: `module5.intro` → `common.intro.how` → `common.intro.controls` → για κάθε βήμα
`module5.step.<βήμα>` → μετά από κάθε απάντηση ένα από τα `common.known.*` ή
`common.unknown.*` → στο τέλος ένα από τα `common.outro.all`, `.some`, `.none`.

Βήματα του module5, με τη σειρά: `tabs`, `new-tab`, `close-tab`, `nav-buttons`,
`address-bar`, `search`, `bookmark`, `history`, `page`, `zoom`, `find`.

Τα `module5.hint.*` και `common.idle.*` **δεν παίζουν πια**. Ο Οδηγός δεν διακόπτει
όποιον καθυστερεί να απαντήσει. Τα κείμενα μένουν στα scripts, με τα ίδια ids, αν
χρειαστούν ξανά. Η ηχογράφησή τους είναι προαιρετική, και το script ελέγχου απλώς τα
μετράει χωριστά. Αν όμως βάλεις hint/idle mp3, το `--generate --include-optional` τα
παράγει.

## Τι γίνεται όταν δεν υπάρχει ήχος

- **Λεζάντες:** η κάρτα κάτω από την προσομοίωση γράφει πάντα το κείμενο του clip που
  ακούγεται, χωρίς τα `[tags]` και τις γραμμές `>`. Η λεζάντα βγαίνει από το ίδιο κείμενο
  με τη φωνή, άρα δεν μπορούν να πουν διαφορετικά πράγματα, αρκεί το mp3 να έχει βγει από
  την τελευταία εκδοχή του κειμένου (γι' αυτό υπάρχει το manifest).
- **Αρχείο που λείπει ή δεν φορτώνει:** ο Οδηγός δεν κολλάει. Δείχνει τη λεζάντα και
  συνεχίζει μετά από όσο χρόνο θέλει κάποιος για να τη διαβάσει (55 ms ανά χαρακτήρα,
  τουλάχιστον 2,5 δευτερόλεπτα). Ένα αρχείο που αρχίζει να κατεβαίνει αλλά δεν τελειώνει
  έχει όριο: διπλάσιο χρόνο ανάγνωσης συν 5 δευτερόλεπτα. Το ίδιο ισχύει αν η δημιουργία
  ή το `play()` του ήχου πετάξει σφάλμα.
- **Ο browser μπλοκάρει τον αυτόματο ήχο:** ίδια συμπεριφορά με το αρχείο που λείπει. Ο
  ήχος ξεκινά από το κουμπί «Ξεκινάμε», που πατά ο ίδιος ο χρήστης, οπότε συνήθως
  επιτρέπεται.
- **Σίγαση:** το κουμπί «Σίγαση» σταματά αμέσως τη φωνή και ο Οδηγός συνεχίζει μόνο με
  λεζάντες. Η επιλογή μένει αποθηκευμένη στον browser για την επόμενη φορά.
- **«Ξανά»:** ξαναπαίζει το clip που φαίνεται στη λεζάντα, από την αρχή.
- **Διακοπή:** ακούγεται ένα clip τη φορά. Αν ο χρήστης απαντήσει πριν τελειώσει η φωνή,
  το clip σταματά και παίζει το επόμενο. Η «Έξοδος» και η αλλαγή σελίδας σταματούν τον
  ήχο αμέσως.

## Συχνά λάθη

- `module5.step.tabs.MP3` ή `module5-step-tabs.mp3`: το αρχείο δεν βρίσκεται. Το script
  ελέγχου το δείχνει ως «χωρίς αντίστοιχο `## id`».
- Ένα mp3 με όλα τα βήματα μαζί: παίζει ολόκληρο στο πρώτο βήμα και τα άλλα μένουν
  σιωπηλά.
- Αλλάξατε κείμενο στο script αλλά όχι το mp3: η λεζάντα λέει το νέο κείμενο και η φωνή
  το παλιό. Το `--list`/`--missing --json` το δείχνει `outdated` (αν υπάρχει manifest)·
  ξαναβγάλτε το clip με `--clip <id> --generate --execute --force`.
- Ένα άδειο `<id>.mp3` (0 bytes) δεν είναι «προσωρινά εντάξει»: το `check-guide-audio`
  βγαίνει με 1 και το `--missing` το μετράει ως missing/invalid.
