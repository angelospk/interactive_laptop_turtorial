# Οδηγός ήχου — audit pipeline & missing clips (2026-12-29)

Σκοπός: έτοιμο pipeline για να βγάλει ο Angelos τα mp3 των Οδηγών με ElevenLabs και
σκληρότερο audio loading. Δεν έγινε κανένα TTS αίτημα, δεν δημιουργήθηκε κανένα mp3 και
δεν ξοδεύτηκαν credits.

## Σύνοψη

- Scripts: **21** (`docs/guides/*.script.md`), scripted clips: **359** `## id`.
- Clips που παίζει ο Οδηγός σήμερα: **196** μοναδικά (33544 prompt chars με tags,
  29836 caption chars χωρίς tags).
- Προαιρετικά (hint/idle, δεν παίζουν σήμερα): **163** = 161 hint + 2 idle (`common.idle.1`,
  `common.idle.2`).
- `static/audio/guides/` **δεν υπάρχει**· 0/196 played clips έχουν mp3.
- Λείπουν: **196/196 played clips** (όλα). Άδεια/μη-έγκυρα: 0 (δεν υπάρχει φάκελος).
- Out-of-date: **0** μόνο επειδή δεν υπάρχει ακόμα κανένα mp3 ούτε manifest — βλ. caveat
  παρακάτω. Δεν σημαίνει «όλα εντάξει».

## Caveat out-of-date

Όλα τα 196 played clips είναι `missing` (δεν υπάρχει `static/audio/guides/`), άρα δεν
μπορεί να υπάρχει outdated clip. Το detection γίνεται με
`static/audio/guides/manifest.json`, που γράφεται **μόνο** σε πραγματικό
`--generate --execute` (ή με `--write-manifest` αφού επιβεβαιωθεί ότι τα υπάρχοντα mp3
αντιστοιχούν στο σημερινό κείμενο). Μέχρι να γραφτεί manifest, κάθε mp3 που θα μπει
χειροκίνητα είναι `unverified`: το `--list`/`--missing --json` δείχνει `outdated: null`
και `outdated` true μόνο όταν αλλάξει το `sha256(text)` σε σχέση με το manifest.

Το `check-guide-audio.ts` δεν ελέγχει περιεχόμενο/hashes — μόνο ύπαρξη, 0-byte και
άγνωστα ονόματα. Το `generate-guide-audio.ts` προσθέτει magic-byte validation (ID3 ή
MPEG frame sync, ≥128 bytes), hashes και manifest.

## Ανά script (μοναδικά clips που ανήκουν στο script)

Σύνολο = 196 played clips συνολικά (τα shared `common.*` μετράνε μία φορά, στο `common`).

| Script     |   Clips |  Played | Missing played | Optional (hint/idle) | Prompt chars (played) |
| ---------- | ------: | ------: | -------------: | -------------------: | --------------------: |
| `android`  |      29 |      15 |             15 |            14 (14/0) |                  2659 |
| `bank`     |      11 |       6 |              6 |              5 (5/0) |                  1024 |
| `common`   |      17 |      15 |             15 |              2 (0/2) |                  1810 |
| `gov`      |      13 |       7 |              7 |              6 (6/0) |                  1135 |
| `health`   |      11 |       6 |              6 |              5 (5/0) |                   929 |
| `iphone`   |      29 |      15 |             15 |            14 (14/0) |                  2638 |
| `mac`      |      19 |      10 |             10 |              9 (9/0) |                  1558 |
| `module1`  |      11 |       6 |              6 |              5 (5/0) |                  1144 |
| `module2`  |      19 |      10 |             10 |              9 (9/0) |                  1946 |
| `module3`  |      19 |      10 |             10 |              9 (9/0) |                  1527 |
| `module4`  |      19 |      10 |             10 |              9 (9/0) |                  1729 |
| `module5`  |      23 |      12 |             12 |            11 (11/0) |                  2786 |
| `module6`  |      15 |       8 |              8 |              7 (7/0) |                  1224 |
| `module7`  |      15 |       8 |              8 |              7 (7/0) |                  1331 |
| `module8`  |      21 |      11 |             11 |            10 (10/0) |                  2272 |
| `module9`  |      21 |      11 |             11 |            10 (10/0) |                  1701 |
| `module10` |      13 |       7 |              7 |              6 (6/0) |                  1287 |
| `module11` |      15 |       8 |              8 |              7 (7/0) |                  1280 |
| `module12` |      11 |       6 |              6 |              5 (5/0) |                  1067 |
| `module13` |      11 |       6 |              6 |              5 (5/0) |                  1213 |
| `word`     |      17 |       9 |              9 |              8 (8/0) |                  1284 |
| **Σύνολο** | **359** | **196** |        **196** |              **163** |             **33544** |

## Ανά Οδηγό (τι παίζει τη στιγμή του runtime)

Το `clipIdsFor` προσθέτει και τα shared `common.*` (intro/done/known/unknown/outro), γι'
αυτό το άθροισμα έχει επαναλήψεις (477). Όλα είναι missing όσο δεν υπάρχει φάκελος audio.

| Guide (`guideId`)                  | `moduleId` | Steps | Runtime played clips (incl. shared) | Own played clips |
| ---------------------------------- | ---------- | ----: | ----------------------------------: | ---------------: |
| `module1`                          | `module1`  |     5 |                                  21 |                6 |
| `module2`                          | `module2`  |     9 |                                  25 |               10 |
| `module3`                          | `module3`  |     9 |                                  25 |               10 |
| `module4`                          | `module4`  |     9 |                                  25 |               10 |
| `module5`                          | `module5`  |    11 |                                  23 |               12 |
| `module6`                          | `module6`  |     7 |                                  23 |                8 |
| `module7`                          | `module7`  |     7 |                                  23 |                8 |
| `module8`                          | `module8`  |    10 |                                  26 |               11 |
| `module9`                          | `module9`  |    10 |                                  26 |               11 |
| `module10`                         | `module10` |     6 |                                  22 |                7 |
| `module11`                         | `module11` |     7 |                                  23 |                8 |
| `module12`                         | `module12` |     5 |                                  21 |                6 |
| `module13`                         | `module13` |     5 |                                  21 |                6 |
| `word`                             | `word`     |     8 |                                  24 |                9 |
| `android`                          | `android`  |    14 |                                  30 |               15 |
| `iphone`                           | `iphone`   |    14 |                                  30 |               15 |
| `mac`                              | `mac`      |     9 |                                  25 |               10 |
| `gov`                              | `gov`      |     6 |                                  22 |                7 |
| `health`                           | `health`   |     5 |                                  21 |                6 |
| `bank`                             | `bank`     |     5 |                                  21 |                6 |
| **Σύνολο (με επαναλήψεις shared)** |            |       |                             **477** |          **196** |

## Λίστα missing clips ανά module (196)

- `android` (15): `android.intro`, `android.step.home`, `android.step.open`,
  `android.step.call`, `android.step.home-button`, `android.step.message`,
  `android.step.videocall`, `android.step.font-size`, `android.step.wifi`,
  `android.step.quick`, `android.step.screenshot`, `android.step.camera`,
  `android.step.apps`, `android.step.assistant`, `android.step.safety`
- `bank` (6): `bank.intro`, `bank.step.padlock`, `bank.step.open`, `bank.step.login`,
  `bank.step.transfer`, `bank.step.fake-sms`
- `common` (15): `common.intro.how`, `common.intro.try`, `common.intro.controls`,
  `common.known.1`, `common.known.2`, `common.known.3`, `common.done.1`, `common.done.2`,
  `common.done.3`, `common.unknown.1`, `common.unknown.2`, `common.unknown.3`,
  `common.outro.all`, `common.outro.some`, `common.outro.none`
- `gov` (7): `gov.intro`, `gov.step.intro`, `gov.step.login`, `gov.step.find`,
  `gov.step.download`, `gov.step.authorize`, `gov.step.everyday`
- `health` (6): `health.intro`, `health.step.eprescription`, `health.step.code`,
  `health.step.prescriptions`, `health.step.appointment`, `health.step.pharmacy`
- `iphone` (15): `iphone.intro`, `iphone.step.home`, `iphone.step.open`,
  `iphone.step.call`, `iphone.step.home-button`, `iphone.step.message`,
  `iphone.step.videocall`, `iphone.step.font-size`, `iphone.step.wifi`,
  `iphone.step.quick`, `iphone.step.screenshot`, `iphone.step.camera`,
  `iphone.step.apps`, `iphone.step.assistant`, `iphone.step.safety`
- `mac` (10): `mac.intro`, `mac.step.desktop`, `mac.step.dock`, `mac.step.close`,
  `mac.step.still-running`, `mac.step.quit`, `mac.step.finder`, `mac.step.spotlight`,
  `mac.step.text-size`, `mac.step.cmd`
- `module1` (6): `module1.intro`, `module1.step.hover`, `module1.step.click`,
  `module1.step.double-click`, `module1.step.right-click`, `module1.step.drag`
- `module2` (10): `module2.intro`, `module2.step.text-box`, `module2.step.type`,
  `module2.step.enter`, `module2.step.capitals`, `module2.step.backspace`,
  `module2.step.accents`, `module2.step.language`, `module2.step.at`,
  `module2.step.shortcuts`
- `module3` (10): `module3.intro`, `module3.step.desktop`, `module3.step.taskbar`,
  `module3.step.start`, `module3.step.minimize`, `module3.step.restore`,
  `module3.step.maximize`, `module3.step.close`, `module3.step.quick-settings`,
  `module3.step.task-view`
- `module4` (10): `module4.intro`, `module4.step.open`, `module4.step.folder`,
  `module4.step.new-folder`, `module4.step.select`, `module4.step.copy`,
  `module4.step.cut`, `module4.step.rename`, `module4.step.delete`, `module4.step.drag`
- `module5` (12): `module5.intro`, `module5.step.tabs`, `module5.step.new-tab`,
  `module5.step.close-tab`, `module5.step.nav-buttons`, `module5.step.address-bar`,
  `module5.step.search`, `module5.step.bookmark`, `module5.step.history`,
  `module5.step.page`, `module5.step.zoom`, `module5.step.find`
- `module6` (8): `module6.intro`, `module6.step.open`, `module6.step.read`,
  `module6.step.reply`, `module6.step.forward`, `module6.step.delete`,
  `module6.step.attach`, `module6.step.send`
- `module7` (8): `module7.intro`, `module7.step.open`, `module7.step.cells`,
  `module7.step.type`, `module7.step.numbers`, `module7.step.bold`,
  `module7.step.sum`, `module7.step.functions`
- `module8` (11): `module8.intro`, `module8.step.padlock`, `module8.step.secure-site`,
  `module8.step.cookies`, `module8.step.passwords`, `module8.step.bank`,
  `module8.step.two-factor`, `module8.step.gov`, `module8.step.privacy`,
  `module8.step.wifi`, `module8.step.habits`
- `module9` (11): `module9.intro`, `module9.step.open`, `module9.step.wifi`,
  `module9.step.bluetooth`, `module9.step.printer`, `module9.step.display`,
  `module9.step.accessibility`, `module9.step.sound`, `module9.step.apps`,
  `module9.step.install`, `module9.step.task-manager`
- `module10` (7): `module10.intro`, `module10.step.inbox`, `module10.step.signs`,
  `module10.step.report`, `module10.step.attachments`, `module10.step.passwords`,
  `module10.step.other-scams`
- `module11` (8): `module11.intro`, `module11.step.what`, `module11.step.open`,
  `module11.step.call`, `module11.step.mute`, `module11.step.end`,
  `module11.step.tips`, `module11.step.meeting`
- `module12` (6): `module12.intro`, `module12.step.what`, `module12.step.open`,
  `module12.step.find`, `module12.step.declaration`, `module12.step.help`
- `module13` (6): `module13.intro`, `module13.step.what`, `module13.step.ask`,
  `module13.step.voice`, `module13.step.ai-or-google`, `module13.step.limits`
- `word` (9): `word.intro`, `word.step.open`, `word.step.type`, `word.step.bold`,
  `word.step.center`, `word.step.size`, `word.step.styles`, `word.step.list`,
  `word.step.save`

Τα 163 optional (161 hint + 2 idle) λείπουν επίσης, αλλά δεν τα ζητά ο Οδηγός σήμερα.

## Πηγή κειμένου + tags

- Πηγή αλήθειας: τα `docs/guides/*.script.md`, parse με `src/lib/guides/script.ts`
  (`parseScript`), το ίδιο που χρησιμοποιεί και ο Οδηγός.
- Κάθε `## <id>` ορίζει clip· prompt text = οι γραμμές κάτω από τον τίτλο μέχρι το επόμενο
  `##`, χωρίς τις γραμμές `>` (σημειώσεις), με trim. Τα `[audio tags]` μένουν μέσα στο
  prompt και στέλνονται στο TTS.
- Caption = `stripTags(text)`: αφαιρεί `[...]`, μαζεύει κενά — το ίδιο κείμενο που
  δείχνει η κάρτα.
- Hash: `sha256(text)` του prompt **με** tags (και `captionSha256` του caption). Το
  manifest κρατά `textSha256`, `captionSha256`, `chars`, `captionChars`, `generatedAt`,
  `modelId`, `voiceId`, `file`.
- Παράδειγμα (`module5.step.tabs`, `sha256=a2d02729…`):
  `text = "[calm, warm] Ξεκινάμε από πάνω. … [pause] … [softly] Το ξέρατε αυτό;"`.
  Ακριβές prompt: `bun run scripts/generate-guide-audio.ts --clip module5.step.tabs`.
- Το script id δεν αλλάζει ποτέ· η λίστα/id mapping είναι σταθερή. Το `--list` δείχνει
  flags `played` / `optional,hint` / `optional,idle` και char counts.

## Credentials & τι λείπει

- Env του shell: κανένα από `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`,
  `ELEVENLABS_MODEL_ID`, `ELEVENLABS_OUTPUT_FORMAT` δεν είναι set.
- Vault (`acct ls elevenlabs`): υπάρχει `elevenlabs/main` με πεδίο `ELEVENLABS_API_KEY`.
  Το κλειδί είναι παρόν (έλεγχος `test -n` μέσα σε `acct run` χωρίς εκτύπωση τιμής).
  Το vault item **δεν** έχει `ELEVENLABS_VOICE_ID`.
- Read-only API probe (χωρίς TTS, χωρίς credits):
  - `GET https://api.elevenlabs.io/v1/user` → **HTTP 401** `missing_permissions`
    (`user_read`).
  - `GET https://api.elevenlabs.io/v1/voices` → **HTTP 401** `missing_permissions`
    (`voices_read`).
  - Αυτό σημαίνει ότι το κλειδί αναγνωρίζεται ως valid scoped key, αλλά δεν επιτρέπει
    ανάγνωση λογαριασμού/quota/φωνών. Δεν επιβεβαιώθηκε αν έχει `text_to_speech`
    permission (θα φανεί στο πρώτο generation) ούτε πόσο character quota έχει.
- **Λείπει**: (1) `ELEVENLABS_VOICE_ID` — ελληνική φωνή από το UI· (2) επιβεβαίωση
  μοντέλου Eleven v4 (`eleven_v4`) / audio tags στο UI· (3) προαιρετικά κλειδί με
  `voices_read`/`user_read` ή έλεγχος quota στο UI.
- Το `ELEVENLABS_API_KEY` δεν τυπώνεται ποτέ· όλα τα commands το τραβάνε με
  `acct run elevenlabs/main -- ...`.

## Exact commands (για αύριο)

```bash
# 0) Presence (no secret printed)
acct ls elevenlabs
acct run elevenlabs/main -- sh -c 'test -n "$ELEVENLABS_API_KEY" && echo present || echo missing'

# 1) List / inspect
bun run scripts/check-guide-audio.ts
bun run scripts/generate-guide-audio.ts --missing
bun run scripts/generate-guide-audio.ts --list
bun run scripts/generate-guide-audio.ts --clip module5.step.tabs
bun run scripts/generate-guide-audio.ts --missing --json --out docs/audits/audio-missing.json

# 2) Dry run (default; NO credits spent)
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --generate --missing

# 3) Generate all missing played clips (needs voice id; optionally add ELEVENLABS_VOICE_ID to vault first)
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts \
  --generate --execute --missing --voice-id <VOICE_ID>

# 4) Single clip regenerate (e.g. text changed / bad read)
acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts \
  --clip module5.step.tabs --generate --execute --voice-id <VOICE_ID> --force

# 5) Verify
bun run scripts/check-guide-audio.ts              # exit 0
bun run scripts/generate-guide-audio.ts --missing # 0 missing
bun run scripts/generate-guide-audio.ts --list | tail -5

# 6) Commit (after listening in bun run dev)
git add static/audio/guides/*.mp3 static/audio/guides/manifest.json docs/guides/*.script.md
git commit -m "Add guide narration audio"
```

REST call που κάνει το `--generate --execute`:
`POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128`,
headers `xi-api-key: $ELEVENLABS_API_KEY`, `Content-Type: application/json`,
`Accept: audio/mpeg`; body `{ text, model_id: "eleven_v4", voice_settings: { stability:
0.5, similarity_boost: 0.75 } }`. Concurrency default 2, retries default 3 με backoff
(429/5xx/network), timeout stall handled client-side, validation ID3/frame-sync, atomic
rename. Λεπτομέρειες στο `docs/guides/audio-workflow.md`.

## Morning checklist (Angelos)

1. Άνοιξε ElevenLabs UI → διάλεξε ελληνική φωνή → αντίγραψε voice ID. Επιβεβαίωσε ότι το
   μοντέλο (Eleven v4 / `eleven_v4` ή ό,τι δείχνει το UI) μιλά ελληνικά και
   υποστηρίζει audio tags. Αν διαφέρει, κράτα το `--model-id`/`ELEVENLABS_MODEL_ID`.
2. Πρόσθεσε `ELEVENLABS_VOICE_ID` στο vault item `elevenlabs/main` (ή περνά `--voice-id`),
   και βεβαιώσου ότι το API key έχει permission Text to Speech (και αρκετό quota).
3. Τρέξε dry run: `acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --generate --missing`.
   Δες 196 clips / 33544 prompt chars, endpoint, voice, model.
4. Τρέξε το generation με `--execute --missing`. Άκουσε 2-3 clips· αν η φωνή/ταχύτητα δεν
   αρέσει, ξαναβγάλε όλα (`--force`) μετά από αλλαγή voice/settings πριν συνεχίσεις.
5. Έλεγξε `bun run scripts/check-guide-audio.ts` (0), `--missing` (0), και δοκίμασε έναν
   Οδηγό στο `bun run dev` (ήχο, λεζάντες, Σίγαση, Ξανά). Αν υπάρχει `manifest.json` και
   αλλάξει κείμενο αργότερα, το `--list`/`--json` δείχνει `outdated` και ξαναβγάζεις
   μόνο εκείνο με `--clip <id> --force`.
6. Commit mp3 + `manifest.json` μαζί με τυχόν αλλαγή script. Τα hints/idle μένουν
   προαιρετικά (ή `--include-optional` αν θέλεις να υπάρχουν).

## Audio loading / timing audit

Files: `src/lib/guides/audio.ts`, `src/lib/guides/clipLoader.ts`,
`src/lib/components/lessons/interactive/GuideLesson.svelte`.

Τι ισχύει σήμερα (ελεγμένο):

- **Lazy load ανά clip, χωρίς preload:** `createGuideAudio` φτιάχνει νέο `Audio` μόνο
  στο `play(id, caption, onEnd)`, όταν παίξει το clip. Καμία φόρτωση όλων των mp3.
- **Scripts:** lazy `import.meta.glob` (common + το script του Οδηγού, όχι 21 αρχεία μαζί),
  cache ανά guide + dedupe inflight. Τώρα και cache ανά script file: το `common.script.md`
  γίνεται parse **μία φορά** για όλους τους Οδηγούς (shared `Clip` objects), και ένα
  αποτυχημένο load δεν μένει κολλημένο στην cache.
- **Fallback captions** όταν λείπει/αργεί/μπλοκάρει/σπάσει ο ήχος: `readingMs` = 55ms ανά
  χαρακτήρα, min 2500ms. `onerror` και rejected `play()` πέφτουν σε fallback· stall timeout
  `2*reading + 5000ms`· ένα clip τη φορά (`silence()` πριν από κάθε `play`, clear timer και
  handlers, pause). Μόλις κλείσει το clip, `silence()` καθαρίζει.
- **Unlock στο πρώτο gesture:** το «Ξεκινάμε» πατάει χειριστής και ξεκινά το intro. Αν τα
  clips είναι ήδη φορτωμένα (`clips?.get(id)`), το `audio.play()` γίνεται μέσα στο click.
  Αν δεν έχουν φορτωθεί, το `play()` τρέχει μετά από promise → μπορεί να μπλοκαριστεί από
  autoplay policy και να πέσει σε captions (δεν κολλάει).
- **Mute persistence:** `GuideLesson` αποθηκεύει `localStorage['guide-muted']`, το
  φορτώνει στο mount, `audio.setMuted` κάνει pause και fallback reading time αν σιγάσεις
  mid-clip.
- **Cleanup on navigation:** `$effect` cleanup κάνει `audio.stop()` (ακυρώνει `saySeq`,
  pause, clear timer/handlers)· `finish()`/`exit()` επίσης `audio.stop()`.
- **Cache/μέγεθος:** μόνο parsed scripts στη μνήμη· κανένα mp3 στον κώδικα/bundle. Όταν
  μπουν τα 196 mp3, συνολικό script ~33.5k prompt chars (το μέγεθος mp3 εξαρτάται από
  bitrate `mp3_44100_128` ~16 KB/s· να μείνει το lazy loading).

Μικρές ασφαλείς αλλαγές που έγιναν (με tests):

1. `audio.ts`: αν `createAudio()` ή `audio.play()` πετάξει **συγχρόνως**, το clip πέφτει
   στο reading-time fallback αντί να σπάσει το flow του Οδηγού. Tests: 2 νέα cases στο
   `audio.test.ts`.
2. `clipLoader.ts`: parse cache ανά script file (ένα parse του common αντί για ένα ανά
   Οδηγό), κοινά `Clip` objects, failed file load δεν cache-άρεται, inflight dedupe
   διατηρείται. Tests: νέο `clipLoader.test.ts` (3 cases).

Μεγαλύτερα ideas που **δεν** υλοποιήθηκαν (για να μην αλλάξει η συμπεριφορά):

- **Unlock/prime μέσα στο click:** κράτα ένα επαναχρησιμοποιούμενο `Audio` element ή
  κάλεσε `play()` στο «Ξεκινάμε» και περίμενε τα clips πριν το `begin` (ή `preload` του
  πρώτου clip) ώστε να μη χάνεται το πρώτο clip σε slow load + autoplay block.
- **Preload του επόμενου clip** (π.χ. `<link rel=prefetch>` ή `audio.preload`) μειώνει
  την καθυστέρηση έναρξης αλλά προσθέτει bandwidth/πολυπλοκότητα cache.
- **Επαναχρησιμοποίηση ενός Audio element** / LRU cache: αποφεύγει νέο decode στο «Ξανά»,
  αλλά θέλει προσοχή σε stale events και memory· το browser HTTP cache καλύπτει ήδη τα
  δικά του.
- **Abort ανοιχτού download στο stop/navigation** (`el.src = ''` / `el.load()`): ελευθερώνει
  bandwidth άμεσα αντί να περιμένει GC του detached element.
- **Manifest check στο UI/build:** προειδοποίηση ή μικρό indicator όταν
  `outdated`/missing, ώστε να μη νομίζει κάποιος ότι ακούγεται το σωστό κείμενο.
- **Κατάσταση «χωρίς ήχο»** (π.χ. μήνυμα/aria-live ότι παίζουν μόνο λεζάντες) — product
  απόφαση, όχι bug· σήμερα το fallback είναι σιωπηλό επίτηδες.

## Checks που έτρεξαν

- `bunx vitest run --project server src/lib/guides`: 7 files, **118 tests passed**
  (includes 3 new audio + 3 new clipLoader tests).
- `bun run scripts/check-guide-audio.ts`: exit 1 αναμενόμενα (196 missing, φάκελος
  δεν υπάρχει).
- `bun run scripts/generate-guide-audio.ts --help` / `--missing` / `--list` / `--clip` /
  `--json` / `--hash` / `--generate` dry-run / `--generate --execute` χωρίς key (exit 2,
  κανένα request) / `--generate --execute --dry-run` conflict (exit 2): OK.
- `timeout 90 bunx vitest run --project client src/lib/components/lessons/interactive/GuideLesson.svelte.test.ts src/lib/components/lessons/interactive/GuideLesson.tasks.svelte.test.ts`:
  **2 files / 22 tests passed** (browser tests τρέχουν κανονικά με Playwright chromium).
- Δεν έγινε TTS call, δεν γράφτηκε κανένα mp3/manifest, δεν έγινε commit.
