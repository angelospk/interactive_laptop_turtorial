# Overnight pass — 2026-12-29 (07:00–~08:00 EET)

deepseek-worker v12 · Mode B · advisor: claude-opus-5-6 (low)
Dual review: **GPT-6.3 Astra (medium): APPROVE** (round 2, μετά από REVISE) · **Gemini Helium (medium): no blockers** (nits: 4 fixed, υπόλοιπα declined με λόγο).
Branch: `overnight/tutorial-overhaul-20261229` · base `9043503` (`main`/`origin/main`) · merged στο `main` + pushed (δες commits παρακάτω).

## Τι έγινε (με απλά λόγια)

### 1. Αρχική & συσκευή
- Ο υπότιτλος ακολουθεί τη συσκευή (`device_subtitle_*`), όχι «Windows 11» για όλους· generic `app_subtitle` για login/χωρίς συσκευή.
- `groupModulesForHome()`: κάθε ενότητα εμφανίζεται **μία φορά** — «Για τη συσκευή σου» (ενότητες μόνο της συσκευής), σχετικές/γενικές κατηγορίες, και κλειστό `<details>` «Άλλες συσκευές & υπόλοιπα μαθήματα» (τίποτα κρυφό).
- **Mobile track first**: Android/iPhone ξεκινούν από τη δική τους ενότητα (Οδηγός → Βασικά) στο «Συνέχεια» και στο `/synergos`, πριν από universal desktop modules (`deviceResumeModuleOrder`, `together.ts`). Τα Windows/Mac κρατούν τη σειρά (ποντίκι/πληκτρολόγιο πρώτα).
- Το «Συνέχεια» δείχνει Ελληνικό τίτλο και για readings (όχι `read-esm...` key).
- `PracticeScreen` ακολουθεί το `moduleSimulationPlatform`: Windows/Mac/κινητό αντί για πάντα Windows· το `getNextModuleId` σέβεται τη συσκευή (Android → gov, όχι iPhone/Mac).

### 2. Curriculum & progression
- Και τα **20 modules** σε id-based `moduleSections` (immutable lesson IDs) με `completionRole: 'base'`· καμία αλλαγή ID/key/URL/progress/schema, κανένα row δεν σβήστηκε. Κανένα disabled μάθημα (`module1-lesson6`, `module2-lesson9`) δεν είναι σε base path (contract test).
- Οι βάσεις ακολουθούν την πρόταση του audit (π.χ. module9: Wi-Fi/οθόνη/προσβασιμότητα/ήχος/μεγαλύτερα γράμματα/κλείσιμο κολλημένου· word: γράφω+αποθηκεύω· module7: λίστα+SUM· module8: βασικοί κανόνες ασφαλείας· module10: πρώτα email/SMS/τηλεφωνικά σενάρια).
- Σειρά εμφάνισης: Οδηγός → πράξη → **Θεωρία κλειστή σε `<details>`** → υπόλοιπα. Η σελίδα ενότητας έχει κάρτα **«Συνέχισε από εδώ»** (`pickModuleNextLesson`) + σήμανση «Προτείνεται τώρα». Ο Οδηγός δεν προτείνεται ποτέ ως «επόμενο» μετά την πράξη (review finding → regression test).
- Οι κάρτες δεν δείχνουν πια αριθμούς (ο reordering θα έδειχνε 2,7,8… ενώ το runner μετρά `orderIndex`· τα titles κρατούν την αρίθμηση του περιεχομένου) — icons ανά τύπο (Οδηγός/Θεωρία/πράξη).

### 3. Ψηφιοποίηση & περιεχόμενο (safe fixes)
- iPhone hints: force-close (swipe-up App Switcher, όχι Android «Πρόσφατες εφαρμογές») + quick-torch (Κέντρο Ελέγχου πάνω δεξιά, όχι γραμμή ώρας) με tests.
- Prerequisites: `module1-lesson7` δεν εξαρτάται από disabled `module1-lesson6` (null), `module2-lesson7 → 6c`· contract test απαγορεύει enabled→disabled/άλλου module/μεταγενέστερο.
- Reading descriptions: `Θεωρία ΕΑΨΙ` → `Θεωρία — διάβασέ τη όποτε θέλεις` (i18n el/en)· διόρθωση λατινικού «H» σε «Η εφαρμογή Messenger/Viber».
- Quiz rationales: explanations σε `module10-lesson7`/`8` + τυπογραφικό «προσφώνηση».
- Dead links: gov.gr QR 404 → `https://www.gov.gr/el/categories/polites-kai-kathemerinoteta`; `syntaxeis.gov.gr` → e-EFKA; 4× `http://` → `https://`; escaped Vimeo underscores (`player\_id`→`player_id`, `app\_id`→`app_id`) σε 22 md.
- Typing: σωστή απάντηση = 100, χωρίς hidden speed bonus/timer (test με αργή σωστή απάντηση).

### 4. Βιβλιοθήκη
- Κουμπί «Αρχική», `<details>` ανά course (πρώτο ανοιχτό, όλα ανοιχτά σε αναζήτηση), αναζήτηση τίτλων χωρίς τόνους + τελικό σίγμα `ς→σ`, σωστό πλήθος αποτελεσμάτων, ανθρώπινοι τίτλοι ενοτήτων στα «Σχετικές ασκήσεις», breadcrumb Αρχική.

### 5. UI/UX (P0 από το design review)
- `--ring: var(--brand)` (focus contrast ≥3:1 αντί 2.63:1).
- TextSizeToggle στη σελίδα ενότητας.
- PracticeScreen platform-aware, LessonCard χωρίς τεχνικά numbers/score clutter.
- Mockups + specs + screenshots: `docs/mockups/redesign-2026-12-29/` (pilot screenshot πραγματικού app: `screenshots/actual-home-android-after.png`).

### 6. Audio / ElevenLabs
- `scripts/generate-guide-audio.ts`: `--list`, `--missing [--json] [--out]`, `--clip <id>`, `--hash`, `--generate` (dry-run default)· `--execute` καλεί ElevenLabs REST `POST /v1/text-to-speech/{voice_id}?output_format=mp3_44100_128`, concurrency 2, retries/backoff, mp3 magic validation, atomic write, manifest hashes· αρνείται unknown ids. **Δεν έγινε κανένα TTS, κανένα mp3, 0 credits.**
- `docs/guides/audio-workflow.md` + `docs/audits/audio-pipeline-2026-12-29.md`: 196 played clips (33.544 prompt chars), 163 optional hints/idle· όλα 196 λείπουν, `static/audio/guides/` δεν υπάρχει.
- Audio loading hardening: `clipLoader` parse-cache ανά script (failed loads δεν μένουν cached), `audio.ts` fallback αν `createAudio`/`play()` πετάξει sync error.
- Credentials: vault `acct elevenlabs/main` έχει `ELEVENLABS_API_KEY` (scoped key· `user_read`/`voices_read` 401, text_to_speech unverified χωρίς credits). **Λείπει `ELEVENLABS_VOICE_ID`** (διάλεξε ελληνική φωνή στο UI / βάλ' την στο vault) και επιβεβαίωση μοντέλου (default `eleven_v4`). Οδηγίες: `docs/guides/audio-workflow.md` §"Αυτόματο pipeline".

### 7. Audits / research / mockups (workers)
- `docs/audits/curriculum-audit-2026-12-29.md` + `curriculum-inventory-2026-12-29.json` (258 lessons, 20 modules, issues, progression).
- `docs/audits/research-2026-12-29.md` + `link-check-2026-12-29.json` (977 URLs: 864×200, 88×403 κυρίως login-gated NADIA/bot walls, 1×404 που διορθώθηκε, κτλ.) με πηγές/ημερομηνίες (gk/Grok).
- `docs/audits/audio-pipeline-2026-12-29.md`, `docs/mockups/redesign-2026-12-29/` (index.html, 6 flows, DESIGN.md, screenshots).
- `docs/LESSON_REVIEW.md` regenerated: 258 lessons (ήταν stale 218).

## Checks (τελικά)
- `bun run check` (svelte-check): **0 errors, 0 warnings**.
- Server vitest: **873 tests passed** (67 files).
- Playwright e2e: **79 passed** (production build + preview στο :4174· το :4173 ήταν πιασμένο από άλλη διεργασία και δεν το πειράξαμε).
- Browser component tests: **360 tests passed σε 46/46 files** (πλήρες `vitest run --project client`, ~233s). Για να μη κλείνει/κολλάει το shared headless browser όταν τρέχουν πολλά files μαζί, μπήκε `fileParallelism: false` στο client project· το `check` τώρα κάνει και `paraglide-js compile` πριν το `svelte-check` (αλλιώς stale generated messages σπούσαν το pre-push σε νέο worktree).
- ESLint clean στα changed code· Prettier clean στα changed files.

## Πώς να το δεις
- Dev/preview: `bun run db:setup:local && bun run dev` (ή το preview στο `http://localhost:4174` αν είναι ακόμα πάνω).
- Mockups: άνοιξε `docs/mockups/redesign-2026-12-29/index.html`.
- Reports/links: `docs/audits/overnight-report-2026-12-29.md`, `docs/audits/curriculum-audit-2026-12-29.md`, `docs/audits/research-2026-12-29.md`, `docs/audits/audio-pipeline-2026-12-29.md`.
- Πραγματικό before/after: πριν το `actual` screenshot έδειχνε raw key + Windows preview σε Android· τώρα `screenshots/actual-home-android-after.png` δείχνει Ελληνικό τίτλο + phone preview + `/modules/android/guide`.

## Τι θέλει ο Angelos το πρωί (access / ενέργειες)
1. **ElevenLabs (audio)**: δώσε voice id + επιβεβαίωσε μοντέλο/ελληνικά· μετά:
   `acct run elevenlabs/main -- bun run scripts/generate-guide-audio.ts --generate --missing --voice-id <VOICE_ID>` (dry-run πρώτα χωρίς `--execute`, δες `--list`/`--clip`). Έλεγχος: `bun run scripts/check-guide-audio.ts`.
2. **NADIA/EAPSI links (91 `jump_to`)**: login-gated (SSO)· χρειάζεται NADIA account/browser session για δείγμα· μη bulk crawl (throttle).
3. **Piraeus e-banking**: curl redirect loop από Akamai/JS· άνοιξέ το σε browser· credentials μόνο αν ελέγξεις post-login.
4. **Bot walls**: Moodle, Udemy, W3C WAI×4, Facebook×4, Microsoft Teams download, opeka.gr timeout — έλεγχος σε κανονικό browser/ελληνικό δίκτυο.
5. **e-OPYY / Gov.gr Wallet**: landing public· TaxisNet/e-OPYY credentials μόνο για εσωτερική ροή.
6. Review των mockups (`DESIGN.md` P1/P2) για κατεύθυνση επόμενου redesign.

## Τι μένει (προτεραιότητα)
- **P1/P2 curriculum**: module9 ακόμα περιέχει mobile quiz/readings (moduleDevices windows) — θέλει απόφαση μετακίνησης/επισήμανσης· module12/gov ενοποίηση πλοήγησης· διπλά password quizzes (module8-lesson5/8, module10-lesson8) & HTTPS/bank overlap· guide completeness (module5 0 tasks, module3-lesson1, module10-lesson13, module13 coverage — τα e2e του guide είναι δεμένα σε 11 βήματα, χρειάζεται σκόπιμη αλλαγή).
- **Περιεχόμενο 2026**: AI voice-clone family scam (interactive), IRIS + confirm name/IBAN + OTP, Gov.gr Wallet usage, e-EFKA certificate, consistent «αν πέσω θύμα» card (verify το 11188 στην astynomia.gr πριν μπει copy).
- **i18n/UX P1**: υπόλοιπα hardcoded ελληνικά σε LessonRunner/Typing/KeyboardAction/home buttons· DeviceOnboarding radio cards/confirm (σπάει one-tap tests)· μόνιμη μπάρα μαθήματος + ενιαία «Βοήθεια»· `/voitheia` + AppNav (P1 mockups)· 200% zoom / πραγματικός browser έλεγχος.
- **Links**: simulated scam domains → `.invalid`/non-clickable (10 domains + `www.mybank.gr` mock)· Apple guides pinned iOS 18.0· NADIA/Cloudflare επαλήθευση με browser.
- **Audio**: ηχητικά υπόλοιπα (προαιρετικά hints/idle), preload επόμενου clip, abort σε navigation, manifest warnings/«λεζάντες μόνο» UI.
- **Tests**: browser client multi-file flake (per-file τρέχει)· review nits που declined (καθαρά code-style/immutability σχόλια).

## Κύριες αποφάσεις (για review)
- Δεν άλλαξα lesson/module IDs, schema, URLs, progress· όλες οι ενότητες απέκτησαν base paths από την πρόταση του audit, με disabled εκτός base.
- Δεν άλλαξα guide βήματα/ροές (τα e2e είναι λεπτομερή)· τα κενά guide μπήκαν ως follow-up issue.
- Δεν άλλαξα DeviceOnboarding one-tap (πολλά tests/ροή)· προστέθηκε ως follow-up.
- Ο αριθμός στα LessonCard αφαιρέθηκε αντί να δείχνει λάθος σειρά· η αρίθμηση runner έμεινε `orderIndex`.
- Καμία επίπτωση σε user progress: νέες συναρτήσεις μόνο διαβάζουν υπάρχον progress map.

## Commits
(δες `git log --oneline 9043503..main`· περιλήψεις: device-aware next module· home χωρίς διπλότυπα+συσκευή· id-based sections+θεωρία folded+next step· library search/fold· content iPhone/prereqs/links· typing correctness· audio pipeline+fallback· P0 UX· audits/mockups/docs· phone track-first+reading titles· review fixes.)
