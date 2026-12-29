# Curriculum & lesson audit — 2026-12-29

Scope: read-only audit of all seeded lessons in `/home/harold/.t3/worktrees/interactive_laptop_turtorial/overnight-tutorial-over-def05a573061371e`.
Only two files were written: this report and `docs/audits/curriculum-inventory-2026-12-29.json` (exhaustive per-lesson inventory + issues + proposed progression). No src/scripts/messages/content/config changes, no build/e2e/server runs, no git writes.

**Working-tree note (important for the lead).** The audit baseline was captured at ~07:06 on 2026-12-29 (seeds unchanged from commit `9043503`). While the audit ran, concurrent uncommitted changes appeared in the same worktree (`moduleOrganization.ts`, `+page.svelte`, library, `LessonCard.svelte`, messages, guide audio files). At ~07:13 those changes already: converted `moduleSections` to id-based sections with `completionRole` for all 20 modules; moved theory sections after practice and folded `Θεωρία` in `<details>` on the module page; added a module «Συνέχισε από εδώ» card + «Προτείνεται τώρα» badge; renamed module2 section to «Συντομεύσεις & πιο προχωρημένα»; de-duplicated home device cards via `groupModulesForHome` and folded other-device modules. This report keeps the baseline findings (they explain *why*) but marks those items **already applied in working tree — verify diff/tests**; the inventory JSON's module section/base-path fields were re-read from the working tree, and `issues[].status` records what was observed fixed. The implementation agent's chosen base paths differ from my proposed lists (see “Base-path review” below) — review before merging.

## Verification & counts

Commands run (all exit 0, no errors):

```bash
bun run scripts/dump-lesson-inventory.ts   # modules 20 / lessons 258
bun run scripts/dump-lesson-review.ts      # 405 lines (stale docs/LESSON_REVIEW.md says 218)
bun run scripts/audit-content.ts           # by-type, by-module, disabled, duplicates
# + /tmp scripts importing seeds/moduleOrganization/guides to enrich every lesson
```

| Fact | Value |
|---|---|
| Modules seeded / enabled | **20 / 20** (all enabled) |
| Lessons seeded / enabled / disabled | **258 / 256 / 2** |
| Disabled lessons | `module1-lesson6` (scroll), `module2-lesson9` (function keys) |
| Lesson types (258) | desktop-simulation 80, mobile-sim 42, reading 36, quiz 23, guide 20, typing 8, browser 8, gov-simulation 8, mac-simulation 7, keyboard-action 6, scam-spotter 5, click 3, health-simulation 3, hover 2, drag 2, mobile-tap 2, double-click 1, right-click 1, scroll 1 |
| Difficulty | beginner 144, intermediate 81, advanced 33 |
| Reading rows / unique md files | **36 / 34** (2 md files duplicated across modules) |
| Guide lessons / guide definitions | 20 / 20 (all definitions exist, module matches, step lesson IDs all resolve) |
| Goal-driven lessons | 148 (98 distinct goals; 2 registry goals unused: `email-attachment`, `mobile-open-app`) |
| Manifest | 6 courses, **17 chapters, 91 subsections**; 33 subsections have `lessonLinks`; 58 have no reading lesson link; 35/36 reading rows are in manifest (`mac-intro` md is not) |
| Exact duplicate config groups | 2 pairs (see below) |
| Literal key readings | 35 titles + 35 descriptions (`Θεωρία ΕΑΨΙ`), all in English UI left in Greek |
| Missing i18n keys (excluding literal reading titles/desc) | 0 el / 0 en; 65 quiz question/option keys used by name, 0 missing |
| Escaped `\n` / `\\n` in strings | 0 found |
| URLs in visible config | module10-lesson9 & 11 fake scam URLs (intentional; 2 readings also carry nadia sourceUrl) |
| Timed lessons (`timeLimit`) | 16 (8 module1 + 8 typing); 9 module1 lessons `gameMode:true` |
| Modules with declared base path | baseline 6 (`android`, `iphone`, `mac`, `gov`, `health`, `bank`); working tree 07:13: **20/20** |
| Stale docs | `UX_AUDIT_2026-10-03.md` / `LESSON_REVIEW.md` say 218 lessons; actual **258**. `LESSON_REVIEW.md` is stale regenerated output (405 lines vs current 258). |

Coverage/gaps: all 258 lessons programmatically inspected, plus targeted reading of seeds, guide defs, `moduleOrganization.ts`, `LessonRunner`/`LessonTemplate`/`TypingLesson`/`KeyboardActionLesson`/`LessonCard`, home page and manifest/markdown structure. Not done (scope lock): browser/device run, full WCAG re-measure, line-by-line factual proofreading of all 8,240 md reading lines.

## Already-fixed audit items (do NOT redo)

The 2026-10-03 UX audit is partly stale against current code:
- Difficulty labels are translated (`LessonCard.svelte:59`, `LessonTemplate.svelte:67` use `difficulty_*`; keys exist el/en).
- Typing lessons now show click/type/Enter steps and a visible Enter submit button (`TypingLesson.svelte:150-225`); `TypingLesson` was fixed in commit `d5d9164`.
- `app_subtitle` is now `Διαδραστικά μαθήματα για υπολογιστή και κινητό` / `Interactive lessons for computer and phone` (`messages/el.json:5`, `en.json:5`) — no longer “Windows 11”.
- Guide type with spotlight/narration exists (20 definitions); base-path completion semantics exist for 6 tracks; `lessonLinks` now exist in 33 manifest subsections; typing unlock and deep-link guard stay intentionally permissive.

## Concrete findings (exact IDs / files)

### P1 — Progress, ordering & device correctness

1. **Positional section drift (enabled vs all lessons).** *(baseline; fixed in working tree 07:13 by id-based sections — verify).*  `moduleOrganization.ts:212-222` uses positional counts, while the module page passes enabled-only lessons (`listEnabledLessonSummariesForModule`). With `module1-lesson6` disabled, *Βασική εξάσκηση* renders `module1-lesson1..5, module1-lesson7, module1-lesson8` — so the advanced puzzle `module1-lesson8` lands in basic practice; `module2-lesson9` similarly shifts sections. All other positional modules currently match only because none of their lessons are disabled.
2. **Completion semantics inconsistent.** *(baseline; base roles added to all 20 modules in working tree 07:13 — verify base choices below).* Only 6 modules defined `completionRole:'base'`. In the 14 positional modules optional/extension lessons count toward `allComplete`. `module1` labels `module1-lesson9/10` “Επιπλέον εξάσκηση (προαιρετική)” but they still block module completion, and any new lesson demotes a finished learner. `module2` “Συντομεύσεις Windows & ταχύτητα” is a mixed optional group with no base role.
3. **Device/content mismatches.**
   - `module9` is Windows-only (`moduleDevices` / sim `windows`, `moduleOrganization.ts:236-240`) yet contains `module9-lesson12` (quiz: “Το κινητό δεν φορτίζει”, phone charging) and 6 mobile-troubleshooting readings `read-esm006-c1-s2..s7-module9` (`module9-lessons.ts:246`, `eapsi-reading-lessons.ts:459`).
   - `module1`/`module2` are tagged `windows+mac` (`moduleOrganization.ts:71-82`), but `module1` starts with Windows 11 reading `read-esm001-c1-s3-module1` (`eapsi-reading-lessons.ts:24` — same md as module3) and `module2` section is “Συντομεύσεις Windows & ταχύτητα” (`moduleOrganization.ts:292`). `word`/`module7` are tagged `windows+mac` while instructions/simulators use the Windows Start button (`word-lesson1`, `module7-lesson1`).
4. **iPhone gets Android-only hint copy.** `mobile-track.ts:235-243` builds `iphone-force-close` from the same def: hint says press «Πρόσφατες εφαρμογές» (κάτω δεξιά) — iOS has no such button (App Switcher via swipe-up). `quick-torch` (`mobile-track.ts:471-482`) assumes top-swipe/clock bar rather than iOS Control Center. (Screenshot prompts are variant-aware; force-close and torch are not.)
5. **Guide gaps.** `module5` guide (`src/lib/guides/module5.ts:8-23`) has 11 steps and **0 practice tasks** — watch-only; `module3` guide omits `module3-lesson1`; `module10` guide omits `module10-lesson13`; `module12` guide only references its quiz. 11 exercises are in no guide step: `module1-lesson6..10`, `module2-lesson9..11`, `module3-lesson1`, `module9-lesson12`, `module10-lesson13`.
6. **Duplicate / overlapping content.**
   - Exact duplicates: `read-esm001-c1-s3-module3` ↔ `read-esm001-c1-s3-module1` (same mdPath/sourceUrl); `read-esm005-c1-s3-module8` ↔ `read-esm005-c1-s3-module10` (separate progress rows for the same md).
   - Password quiz appears 3×: `module8-lesson5` (“Ποιος από τους παρακάτω είναι ο πιο ασφαλής κωδικός;”), `module8-lesson8` (“Ποιος είναι ο πιο ασφαλής κωδικός;”, same answer stem, beginner vs intermediate), and `module10-lesson8` (same question stem). `module8-lessons.ts:104,165`; `module10-lessons.ts:266-288`.
   - HTTPS/padlock: `module8-lesson1` ≈ `bank-padlock-quiz` (near-identical explanation). Secure login: `module8-lesson6` ≈ `bank-secure-login` (same `secure-login` goal). Gov.gr declaration: `module8-lesson7` overlaps `gov-authorize` and `module12-lesson1`. Scam SMS: `module8-lesson11`, `bank-fake-sms-quiz`, `module10-lesson10`. AI assistant: `module13-lesson1..5` overlaps Android/iPhone `*-assistant-*`.
7. **i18n gaps.** 35 reading rows use literal Greek titles + literal description “Θεωρία ΕΑΨΙ” (`eapsi-reading-lessons.ts:7-8`, e.g. lines 222, 237 use Latin `H` in “H εφαρμογή Messenger/Viber”). English locale renders these Greek strings and jargon. Hardcoded Greek UI strings remain in components and show in English locale: `src/routes/+page.svelte:122,131,232,284-287`, `LessonRunner.svelte:747,798-810,860-900`, `TypingLesson.svelte:153-223`, `KeyboardActionLesson.svelte:146` (plus result fallbacks). `QuizLesson` option strings `quiz_password_opt_*`, `quiz_strong_password_opt_*` are intentionally identical in el/en (password examples).
8. **Quiz feedback gap.** `module10-lesson7` and `module10-lesson8` (`module10-lessons.ts:239-288`) have single inline questions with **no explanation** field, unlike all other quizzes (e.g. module8 single-question quizzes use `explanation` key; module8-lesson12/13 multi-question items each have explanations).
9. **Dead internal markdown link.** `content/md/eapsi001/c3/s4.md:271,277` link to `/courses/course-v1:EAPSI+...` root-relative (404 in app); should be absolute `courses.nadia.gov.gr` URL (as `sourceUrl`). Only internal link found across all readings.
10. **Next-module ignores device.** `nextModuleId` follows global enabled order (`src/lib/server/lessonQueries.ts:70-74`, lesson route `+page.server.ts:38-47`); end of Android leads to iPhone, end of iPhone to Mac; `LessonRunner.svelte:289-326` falls back to that module on finish. `nextUnfinished` skips completed lessons well, but module exit still uses global order.

### P2 — UX, cognitive load, metadata

11. **Prerequisite metadata broken.** `module1-lesson7` (enabled) requires disabled `module1-lesson6` (`module1-lessons.ts:153-170`). `module2-lesson7` requires `module2-lesson6`, skipping `6b`/`6c` that sit before it; `module2-lesson10` requires `lesson8`, skipping `lesson7` (`module2-lessons.ts:169-230`). UI currently never locks (`isLessonLocked` always false), so this is latent data inconsistency.
12. **Time pressure & arcade drills.** 16 lessons have `timeLimit` (8 module1 drills incl. disabled scroll with 40s, 8 typing 60–180s); 9 module1 lessons are `gameMode`. `TypingLesson` score = base 60 + speed bonus up to 40 (`TypingLesson.svelte:105-115`) although no countdown is shown; `module2-lesson10` has `minWPM:20`, `module2-lesson11` `minAccuracy:90`. `module1-lesson7..10` are low-value arcade/puzzle practice (partially already grouped).
13. **Theory walls / long readings.** *(baseline; working tree 07:13 moves theory sections to the end and folds them in `<details>` — check reading sizes/links remain).* Tagged theory before practice: module8 7 readings, module9 7, module11 5, module5 4. Longest reading 687 lines (`read-esm001-c1-s4-module9`), average 228 lines; total 8,240 reading lines. `module9` reading set still includes mobile content (see #3).
14. **Difficulty ≠ priority.** Android/iPhone `quick-torch` is `beginner` (default at `mobile-track.ts:499`) yet placed order 22 in last section «Περισσότερα για κάθε μέρα» after advanced lessons; `android-viber-group`/`install-app` intermediate beside it. `mac-text-size`/`pointer-size` intermediate late; `health-lesson6` beginner inside intermediate extension section.
15. **Home duplication / first-screen load.** *(baseline; working tree 07:13 adds `groupModulesForHome` dedup + folded other-device section — verify.)* Device shortlist repeated cards in the category grid: Windows 27, Mac 25, Android/iPhone 21. Hero + toolbar + device section + all 20 modules competed for attention; one clear «Συνέχεια» exists in `ResumeCard` but full catalog was always open.
16. **Home/module hardcoded labels** (also #7): «Βιβλιοθήκη», «Για τον βοηθό μου», «Βασική διαδρομή», «+N επιπλέον», device empty-state text, «Επόμενη Ενότητα», fullscreen prompt, result modal labels.


### Base-path review of the concurrent working-tree implementation

The uncommitted conversion gives every module a base path, which fixes the completion inconsistency. Base IDs chosen there differ from the safer proposal in the JSON (`progression.proposedBasePaths`): review these decisions before merging:
- `module8` base = `lesson1..5` (includes cookie management `lesson4`, password quiz `lesson5`) but **excludes** `module8-lesson9` (2FA) and `module8-lesson11` (public WiFi) — security essentials desired for seniors are not in base. Also duplicate password quiz `lesson8` sits in the same extension section.
- `module9` base = `lesson2,7,8,9,13` (set up for me) — `module9-lesson14` (frozen app/Task Manager) is in «Λύνω προβλήματα» extension, and the phone-charging quiz `module9-lesson12` still sits next to it inside Windows-only module9.
- `module11` base includes all 7 exercises (`lesson7` meeting invite) leaving no extension; `module13` base includes all 5 (Google-vs-AI & limitations no longer optional).
- `module2` base excludes `module2-lesson7` (special characters) and puts it with shortcuts; `module1` base includes precision-click `module1-lesson7` (fine, optional arcade drills 8–10 excluded).
- `module10` base = `lesson1..6` keeps 6 scenarios and defers all scam-spotter/quizzes; `module5` base = the 12 exercises (guide/theory outside base).

## Progression / mastery / engagement proposal (seniors)

**Data rules (non-negotiable):** never rename lesson/module IDs, never delete rows; deprecate via `enabled:false`; change ordering/roles through `moduleSections` (id-based) and i18n only. Progress is keyed by immutable lesson IDs, so all changes below are migration-free and preserve deep links.

**1. Consistent completion semantics (all 20 modules).**
- Convert every long module to **id-based sections** with explicit `completionRole: 'base'` on core skills and `'extension'`/`'optional'` on extras; keep readings and guides outside completion (or `reference`).
- `getModuleCompletion` already supports `hasBase/baseComplete/extension*` (`moduleOrganization.ts:513-562`); use it everywhere so a learner who finished the base path sees «Βασική διαδρομή ολοκληρωμένη» and never gets demoted when new lessons or optional practice are added.
- Proposed stable base IDs per module are in the JSON `progression.proposedBasePaths` (explicit list for all 20 modules; keep existing base for android/iphone/mac/gov/health/bank). Highlights: module1 base = `lesson1..5` (optional 7–10); module2 base = `lesson1..7` + `6b/6c` (shortcuts/speed/test optional); module8 base = `lesson1,2,3,5,9,11` (one password quiz only); module9 base = `lesson2,7,8,9,13,14` (mobile quiz/readings excluded); module10 base = `lesson1,2,9,10,12`; module11 base = `lesson1..6`; word base = `1,2,3,10`; module7 base = `1..5,7`; module12 base = `lesson1`; module13 base = `1,2,3`.
- “Βασική διαδρομή” label lives in i18n, not hardcoded.

**2. Next-step logic.**
- One computed next lesson per learner: first incomplete in base path order (guide first when present), then first incomplete extension, then a device-relevant next module or home. Never jump Android → iPhone → Mac.
- End of module overlay: “Επόμενο: <title>” with 1-line why; if base path complete but extensions remain, offer “Μία ακόμη δεξιότητα” / “Επιστροφή στην αρχή”. Keep “Πίσω στις Ενότητες”.
- Reading/theory never injected into the next-step queue unless the learner opens it.

**3. Mastery semantics.**
- Keep `difficulty` as content complexity only; priority comes from base/extension sections. Add optional mastery signal: a lesson is “known” via guide (`source:'guide'`), “completed” via first correct attempt, “mastered” when a quiz/typing score ≥80 on a no-time-pressure attempt. Mastery is a soft badge, never required for base completion.
- Remove time pressure from completion: typing completion succeeds on correctness; keep WPM/accuracy as optional feedback, not score penalty (or drop bonus from score). Remove `gameMode` failure states; hides countdowns on module1 drills if re-enabled.

**4. Engagement for seniors.**
- Small wins: each lesson = one goal/one screen decision, ≤5–8 minutes; daily goal 1–2 lessons; progress shown as “X από Y μαθήματα” plus base-path badge.
- Home first screen: greeting + **one** «Συνέχεια» card with next lesson title + up to 3 recommended small wins for the chosen device + «Όλα τα μαθήματα» link. Full catalog behind that link (or collapsible by category), never duplicated in the device shortlist. Device-incompatible modules stay reachable under “Άλλες συσκευές” but are not in the first view.
- Family/volunteer helper: existing `/synergos` (“Για τον βοηθό μου”) should be visible on home + module complete screen (“Πες στον βοηθό σου τι έμαθες / ζήτα βοήθεια”), and guide’s «Το ξέρω» helps helpers skip known steps. Keep helper mode simple: no new role/login system required.
- Reminders: lightweight “Πρόγραμμα επανάληψης” card (3 review lessons due) and optional local reminder/browser notification or a printable schedule; avoid intrusive timers/countdowns. Show progress restored on return (ResumeCard already does gap days).
- Cognitive load reduction without breaking deep links/tests: keep current routes, lesson IDs, query notices and progress API; only reorder/group display config + section collapse; keep library freely accessible and link readings contextually (“Θέλω να μάθω περισσότερα”).

## Top 15 prioritized implementation changes

Safe = config/content/i18n/metadata, no schema/progress change. Medium = route/UI logic. Risky = seed/module move or scoring redesign (needs owner review + contract tests).

| # | Change | Files | Risk | Acceptance check |
|---|---|---|---|---|
| 1 | **Already in working tree 07:13 — verify.** Convert `module1`/`module2` sections from positional counts to id-based explicit IDs; base/extension roles per proposal. Fixes lesson8-in-basic drift. | `src/lib/config/moduleOrganization.ts` (now ~278-690), contract tests in `src/lib/config/*` | **Safe** | module page with disabled `module1-lesson6` shows basic = lesson1..5,7 and optional = lesson8..10; `buildLessonSections` test; deep links unchanged. |
| 2 | **Already in working tree 07:13 — verify base choices + i18n label.** Add `completionRole:'base'` to all remaining modules (id-based lists from JSON `progression.proposedBasePaths`), expose base-complete label via i18n on home/module cards. | `moduleOrganization.ts:209-418`, `src/routes/+page.svelte:220-240`, `messages/el/en.json`, tests | **Safe** | Completing base only yields `baseComplete:true`, extension count shown; adding a new lesson never flips completed → incomplete; existing base modules unchanged. |
| 3 | Fix iPhone hint leaks in shared mobile builder (force-close iOS App Switcher text; quick-torch iOS Control Center wording) and align quick-torch section placement/priority. | `src/lib/db/seeds/mobile-track.ts:235-243,471-482`, guides/messages if needed, seed contract tests | **Safe** | `iphone-force-close` hint contains no «Πρόσφατες εφαρμογές» button; iPhone/Android text diff test passes; quick-torch appears earlier without changing base IDs. |
| 4 | Repair prerequisite metadata: remove `module1-lesson7 → module1-lesson6` disabled dependency; chain `module2-lesson7 → 6c`, `10 → 7/8` consistently. | `module1-lessons.ts:153-170`, `module2-lessons.ts:169-230`, `seeds/contracts.test.ts` | **Safe** (metadata; UI never locks) | Contract test: no enabled lesson requires a disabled or later lesson; no skipped predecessor where array order says otherwise. |
| 5 | Localize remaining hardcoded Greek UI strings (home buttons, base-path badge, lesson nav/fullscreen/result, typing/keyboard-copy prompts) into paraglide keys el+en. | `src/routes/+page.svelte:122,131,232,284-287`; `LessonRunner.svelte:747,798-900`; `TypingLesson.svelte:153-223`; `KeyboardActionLesson.svelte:146`; `messages/el/en.json` | **Safe** | English locale renders no Greek UI chrome (except Greek learning content/typing words); message parity test; no layout change at 200% zoom. |
| 6 | Replace 35 literal reading title/description keys: translate description metadata (replace «Θεωρία ΕΑΨΙ» with benefit label) and give titles real i18n keys or documented content-language policy; fix Latin `H` in Messenger/Viber titles. | `eapsi-reading-lessons.ts:7-8,222,237` + all reading entries; `messages/el/en.json`; manifest titles if touched | **Safe** (do not change md content) | No literal-looking keys in rendered `LessonCard`; English UI shows translated description; reading titles remain Greek content where intentional; manifest/seed test. |
| 7 | Add explanations for `module10-lesson7` and `module10-lesson8` quiz questions (and show explanation step in QuizLesson). | `module10-lessons.ts:239-288`, `QuizLesson.svelte`, tests | **Safe** | After wrong/right answer both quizzes display a rationale; QuizLesson test covers per-question explanation. |
| 8 | Fix dead root-relative links in `md/eapsi001/c3/s4.md` to absolute nadia URLs (2 spots), matching manifest `sourceUrl`. | `content/md/eapsi001/c3/s4.md:271,277`, `content/manifest.json` if source changes | **Safe** | Link checker reports 0 internal `/courses/` links; rendered link opens external URL. |
| 9 | Mark overlap content without deleting: choose one base password quiz, move `module8-lesson8`, `module8-lesson5` duplicate, `module8-lesson6/7`, `module8-lesson11` to extension roles; link summary “Δες και στην Τράπεζα/gov.gr”. Keep IDs/progress. | `moduleOrganization.ts` (module8 sections), `module8-lessons.ts` config/i18n hints, guide/messages | **Safe** (display roles only) | Only one password quiz inside module8 base; all overlapping rows still reachable; module8 base IDs from JSON; no row deleted. |
| 10 | Remove speed penalty from completion: typing succeeds on correctness; WPM/accuracy shown only as optional feedback; no countdown/hidden time pressure. | `TypingLesson.svelte:105-115`, `LessonRunner.svelte` scoring, `module2-lessons.ts` timeLimit/minWPM/minAccuracy, tests | **Medium** (scoring/UX) | Slow correct answer completes with success; tests assert timeLimit does not fail or lower completion; audit text updated. |
| 11 | **Already in working tree 07:13 — verify.** De-duplicate home device shortlist: render «Για τη συσκευή σου» as compact 3-card recommendation that excludes modules already in a collapsed catalog, or show Continue + 3 goals + «Όλα τα μαθήματα»; no route/ID changes. | `src/routes/+page.svelte:260-300`, `moduleOrganization.ts` helpers, UI tests | **Medium** | Windows profile sees ≤3 device cards + catalog link, no repeated module cards; all 20 modules reachable; `groupModulesByCategory` tests; deep links unaffected. |
| 12 | Device-aware module exit: filter `nextModuleId` by preferred device, and end of base path returns home with optional next goal; keep global order for “all modules”. | `lessonQueries.ts:70-74`, lesson `+page.server.ts:38-47`, `LessonRunner.svelte:289-326`, module page, tests | **Medium** | Finishing Android never navigates to iPhone; finishing base path shows Continue/home; Android→android next suggestion test; tests for no device. |
| 13 | Guide completeness: add practice tasks (or trim to ≤5 meaningful steps) for module5 guide (0 tasks), add `module3-lesson1` to module3 guide, add `module10-lesson13` to module10 guide, align step order with lesson order. | `src/lib/guides/module5.ts:8-23`, `module3.ts`, `module10.ts`, guide tests | **Safe** | module5 guide has ≥3 practical steps; every enabled exercise covered by a guide step except intentionally informational/extension ones; guide task tests. |
| 14 | **Partially in working tree** (module2 renamed «Συντομεύσεις & πιο προχωρημένα»; copy/cut still in base). Clarify device-tagged modules: rename module2 section to neutral «Συντομεύσεις & ταχύτητα» and move `6b/6c` copy/cut into it; add explicit note for Mac users on word/module7 Windows-simulation, or re-scope tags after owner decision; module9 mobile content labelled/moved out of base (seeds move is risky). | `moduleOrganization.ts:71-82,218-222,287-292`, `eapsi-reading-lessons.ts`, `module9-lessons.ts:246`, messages | **Safe** for labels/roles; **Risky** if moving `module9-lesson12` row/moduleId or changing `moduleDevices` | `moduleDevices` tests reflect intended semantics; module2 Mac profile sees no “Windows” label in section; module9 base excludes phone quiz/reading; move of seeded lesson deferred to owner. |
| 15 | **Theory folding already in working tree 07:13 — verify.** Readability / theory-wall mitigation: collapse theory groups by default or show “Διάβασε αργότερα” with first exercise visible; inline theory buttons next to related exercises; ensure touch targets/focus/reduced motion and 200% zoom; include base-path i18n label. | `src/routes/modules/[id]/+page.svelte`, `LessonCard.svelte`, `src/routes/library/**`, message keys, e2e/UI tests | **Medium** (layout) | First exercise visible without scrolling past 7 readings in module8/9; all theory still accessible; 200% zoom/keyboard nav check; progress/deep links unchanged. |

**Follow-up priority from concurrent diff:** review base-path membership (module8 missing 2FA/public-WiFi; module9 missing end-task; module11/module13 no extensions; module2 special-chars) against `progression.proposedBasePaths`; confirm guides/lesson navigation and tests on the new sections before commit.

**Deferred / risky redesigns (not in top 15 without owner sign-off):** moving `module9-lesson12`/mobile readings into `android`/`iphone` (changes module route & deep links even if progress key survives); merging module12 into `gov` as one card (keep both modules/IDs, change navigation only); changing `moduleDevices` tags for module1/2/word/module7 without Mac-specific content; deleting or hiding rows (`enabled:false`) for overlap/password quizzes; changing stored scoring/star formula.

## Backup data for the lead

The JSON `docs/audits/curriculum-inventory-2026-12-29.json` contains per lesson: `id, moduleId, lessonKey, orderIndex, lessonType, difficulty, enabled, requiredLessonId(s), titleEl/En + keys + literal/missing flags, description, visibleText (goal/instructions/question/prompt/hint/explanation/successMessage), configKeys/configKeySummary/config full, arrayCounts/stepsCount, moduleSection(+completionRole)/moduleSectionIfAllEnabled, moduleDevices/moduleCategory/moduleSimulationPlatform, guideLessonId/moduleGuideId/guideId/step coverage, md path + manifest membership + file stats/links/URLs, duplicateContentMatches (exact config/mdPath/title/near-groups), URLs, escaped-newline/backslash flags, timeLimit/gameMode/minWPM/minAccuracy`. Top-level: `stats`, `modules` (sections, base paths, drift), `guides`, `duplicates`, `issues` (20 structured findings), `progression` (policy + proposed base paths for all 20 modules). Typo check: the only nontrivial gap is that actual visual rendering was not exercised (scope lock); findings are code/data-verified.
