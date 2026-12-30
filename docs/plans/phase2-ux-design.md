# Phase 2: UX and technical design

Written against `beb77a9` plus the uncommitted work found in the tree on 2026-12-30 (section 0.2). Target: the static build (`IS_STATIC_SITE`). The server build must keep working, but gets none of the new UI unless a section says so.

The code in the appendix was type-checked, linted and unit-tested against this repo. Copy it as is. The Svelte components are specified, not prebuilt.

## 0. Read this first

### 0.1 Facts in the current code that will bite you

1. **The onboarding dialog disappears as soon as a device is saved.** `+layout.svelte` mounts it only while `!localProgress.preferredDevice`. Step 2 must hold the device in local state and save both values at the end.
2. **«Δοκίμασε ξανά» deletes the progress row**, `attempts` included. A stuck detector built on today's data would never fire. Step 0 adds `restart()`, which keeps the history.
3. **«Δεν το ξέρω» in a guide leaves no trace today.** Step 0 stores `guideUnknown: true`.
4. **Another agent is building `/playground`** (`src/routes/playground/`, `src/lib/components/playground/`). Do not build a second one. Worker 2 only adds the wizard to it, after it is committed.
5. **`localProgress.init()` runs in the layout's `onMount`, after child components mount.** On a direct page load, wait for `localProgress.hydrated` in an `$effect`. Do not read progress in a child `onMount`.
6. **Pages are prerendered.** Read `?challenge=` only in the browser, as `modules/[id]/+page.svelte` does for `notice`.
7. **Progress lives on one device.** A helper who opens `/synergos` on their own phone sees no data. The page must say so.
8. **`docs/PEDAGOGY_65_PLUS.md` applies.** Above all: no performance timer, no childish tone, and no message that disappears by itself.
9. **No mp3 files are in the repo.** `createGuideAudio` already falls back to a timed caption. Every feature must work without sound.

### 0.2 Build order and file ownership

**Gate: commit the work in progress first.** The tree has uncommitted edits to `+layout.svelte` and `GuideLesson.svelte`, plus new analytics, footer, about, privacy, terms and playground files. Worker 1 edits `+layout.svelte` too, so starting earlier means a conflict.

Then comes Step 0, one small commit by the orchestrator. The four workers start after it and never edit a file they do not own.

| Owner                     | Edits                                                                                                                                                                                                                                                                                                                                                                                                  | Creates                                                                                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Step 0** (orchestrator) | `src/lib/localProgress.svelte.ts`, `src/lib/localProgress.test.ts`, `src/hooks.server.ts`, `src/lib/content/catalog.ts`, `src/lib/content/catalog.test.ts`                                                                                                                                                                                                                                             | one-line stub: `src/routes/challenge/+page.svelte`                                                                                                                                                                                                             |
| **Worker 1** Levels       | `src/routes/+layout.svelte`, `src/routes/+page.svelte`, `src/lib/components/DeviceOnboarding.svelte`                                                                                                                                                                                                                                                                                                   | `src/lib/homeLevel.ts`, `src/lib/homeLevel.test.ts`, `src/lib/components/SkillLevelPicker.svelte`, `src/lib/components/SkillLevelDialog.svelte`, `src/lib/components/StarterCard.svelte`, `src/lib/components/LevelUpBanner.svelte`, `e2e/skill-level.test.ts` |
| **Worker 2** Wizard       | `src/lib/guides/target.ts`, `src/lib/guides/target.svelte.test.ts`, `src/lib/components/lessons/GuideSpotlight.svelte`, `src/lib/components/lessons/interactive/ClickLesson.svelte`, `src/lib/components/lessons/interactive/DragLesson.svelte`, `docs/guides/common.script.md`; last, once committed by its author: `src/routes/playground/+page.svelte` and `src/lib/components/playground/*.svelte` | `src/lib/wizard/{types,machine,placeBubble}.ts`, `src/lib/wizard/wizard.test.ts`, `src/lib/components/lessons/LessonWizard.svelte`, `src/lib/components/lessons/LessonWizard.svelte.test.ts`, `e2e/wizard.test.ts`                                             |
| **Worker 3** Helper       | `src/routes/synergos/+page.ts`, `src/routes/synergos/+page.svelte`                                                                                                                                                                                                                                                                                                                                     | `src/lib/helperInsights.ts`, `src/lib/helperInsights.test.ts`, `src/lib/helperAdvice.ts`, `src/lib/components/HelperInsights.svelte`, `e2e/helper-insights.test.ts`                                                                                            |
| **Worker 4** Share        | `src/lib/components/lessons/LessonRunner.svelte`, `src/lib/components/lessons/LessonRunner.svelte.test.ts`, `src/routes/apates/+page.svelte`, `src/routes/challenge/+page.svelte`                                                                                                                                                                                                                      | `src/routes/challenge/+page.ts`, `src/lib/lessons/activeClock.ts`, `src/lib/lessons/activeClock.test.ts`, `src/lib/challenge/{codec,shareText}.ts`, `src/lib/challenge/challenge.test.ts`, `src/lib/components/ShareChallenge.svelte`, `e2e/challenge.test.ts` |

Nobody edits `messages/*.json`, `README.md`, `docs/FEATURES.md` or the privacy page. The orchestrator updates the docs and the privacy page at the end. No other agent edits `LessonRunner.svelte` while Worker 4 has it, also not for analytics.

**Step 0 checklist**

- Apply appendix A to `localProgress.svelte.ts`. In the test «unknown only removes guide-marked rows», the `guided` row is now `{ completed: false, guideUnknown: true }`.
- `hooks.server.ts`: make `/challenge` and `/playground` public, next to `/apates`. Do the same for `/about`, `/privacy` and `/terms` if their author has not.
- `catalog.ts` `englishEntries()`: add an `/en/…` twin for each of those five pages that is missing. With all five, the fixed page count in `catalog.test.ts` goes from 5 to 10.
- The stub exists because `resolve('/challenge')` is typed by the route list.
- Check the new `SiteFooter` on a lesson page. The lesson owns exactly one screen (`100dvh`), so a footer below it makes the page scroll. If it does, hide the footer on `/modules/[id]/[lesson]`.

### 0.3 Shared rules

- **Copy:** `localize('…')` inline. English is optional. Learner pages (home, challenge) use «εσύ». Lessons, wizard, playground and `/synergos` use «εσείς», as today.
- **Gender:** do not guess it. No «μόνος σου», no «η Μαρία».
- **Look:** reuse the existing tokens and classes: `key`, `key key-primary`, `bg-card`, `border-hairline`, `rounded-[14px]`, `text-brand`, `text-success`. No new colours, badges, confetti, streaks, emoji or countdowns.
- **Size:** body text at least `text-base`. Targets at least 48px, main action 56px (`h-14`). It must work at 360px width and with larger text on.
- **Motion:** only `motion-safe:`. **Focus:** when content is replaced, move focus to the new heading (`tabindex="-1"`).
- **Links:** `resolve` from `$lib/i18n/paths`, never from `$app/paths`.
- **Analytics:** `trackEvent` from `$lib/analytics` already defines the events. Use only these: `level_selected` `{ level }`, `level_up` `{ to }`, `share_challenge` `{ channel }`. Never send a name, a score or a progress value.
- **Storage:** wrap every `localStorage` access in `try`. A failure is silent.

### 0.4 Storage keys

| Key                 | Value                                   | Status                                                 |
| ------------------- | --------------------------------------- | ------------------------------------------------------ |
| `ilp-progress-v1`   | `Record<lessonId, LocalProgressEntry>`  | exists; two optional fields added, old rows stay valid |
| `ilp-device-v1`     | device string                           | unchanged                                              |
| `ilp-skill-v1`      | `{ level, cleanAtSet, snoozedAtClean }` | new (Step 0)                                           |
| `ilp-share-name-v1` | the first name the sender typed         | new (Worker 4)                                         |
| `guide-muted`       | `'1'` / `'0'`                           | exists; the wizard shares it                           |

---

## 1. Worker 1: skill levels and gentle progression

### 1.1 Levels

| `SkillLevel` | Label              | Line below it                            |
| ------------ | ------------------ | ---------------------------------------- |
| `new`        | Δεν έχω ιδέα       | Ξεκινάμε από το μηδέν, ένα βήμα τη φορά. |
| `beginner`   | Αρχάριος           | Κάνω λίγα πράγματα, αλλά θέλω βοήθεια.   |
| `familiar`   | Λίγο εξοικειωμένος | Τα βασικά τα ξέρω. Θέλω να δω τα πάντα.  |

Always read `localProgress.skillLevel`. When no level was chosen, it returns `familiar` for someone with completed lessons, so existing learners lose nothing, and `beginner` for everyone else.

### 1.2 Onboarding step 2

`SkillLevelPicker.svelte`: three full-width buttons, stacked, each with its label and line.

```ts
let {
	current = null,
	onPick
}: { current?: SkillLevel | null; onPick: (level: SkillLevel) => void } = $props();
```

`DeviceOnboarding.svelte`:

- Step 2 exists only when `IS_STATIC_SITE && !dismissable`. «Αλλαγή συσκευής» and the server build behave as today.
- `choose(device)` in that mode sets `pendingDevice = device` and shows step 2. **It saves nothing yet.**
- Picking a level calls `setSkillLevel(level)`, then `setDevice(pendingDevice)`, in that order: the second call unmounts the dialog.
- «Παράλειψη» calls only `setDevice(pendingDevice)`. «Πίσω» returns to step 1.

> **Πόσο εξοικειωμένος νιώθεις;**
> Για να σου δείξουμε όσα χρειάζεσαι και τίποτα παραπάνω. Το αλλάζεις όποτε θέλεις.
> [three levels] · Πίσω · Παράλειψη

`+layout.svelte`: in the static build, do not open onboarding on these route ids: `/challenge`, `/playground`, `/modules/[id]/[lesson]`. Someone who opens a friend's link must not first answer two questions. The dialog appears when they reach the home page.

### 1.3 Home page per level

Use `splitGroupsForLevel` and `pickStarterLesson` from appendix B. Everything folded stays reachable in one closed `<details>`.

| Part, top to bottom              | `new`         | `beginner`                                 | `familiar`                                    |
| -------------------------------- | ------------- | ------------------------------------------ | --------------------------------------------- |
| Header «Βιβλιοθήκη» link         | hidden        | shown                                      | shown                                         |
| Main card                        | `StarterCard` | `ResumeCard`                               | `ResumeCard`                                  |
| `LevelUpBanner`                  | when offered  | when offered                               | never                                         |
| Level row (1.4)                  | shown         | shown                                      | shown                                         |
| Quick links row                  | no            | no                                         | Βιβλιοθήκη · Απάτη ή Όχι; · Ελεύθερη εξάσκηση |
| «Για τη συσκευή σου»             | folded        | open                                       | open                                          |
| «Απάτη ή Όχι;» card to `/apates` | no            | open                                       | in quick links                                |
| Module groups                    | all folded    | basics, device, security open; rest folded | all open, as today                            |
| Other devices                    | folded        | folded                                     | folded, as today                              |

Fold title: `new` «Όλα τα μαθήματα», `beginner` «Περισσότερα μαθήματα».

If `pickStarterLesson` returns `null`, show `ResumeCard` instead of `StarterCard`.

`StarterCard.svelte` props: `{ lesson: ResumeLesson; title: string; started: boolean }`.

> **Ας ξεκινήσουμε** (when `started`: **Συνεχίζουμε**)
> Επόμενο: «{title}»
> [ **Ξεκινάμε** / **Συνέχεια** ] `h-16 w-full text-xl`, `data-testid="starter-continue"`
> [ Θέλω πρώτα να δοκιμάσω ελεύθερα ] outline, links to `/playground`
> Εδώ δεν χαλάει τίποτα. Πάτα ό,τι θέλεις.

Prerendered HTML cannot know the level. In the static build, while `!localProgress.hydrated`, give the area below the title `class="invisible"` so the full list does not flash for a `new` learner. The links stay in the HTML.

### 1.4 Changing the level

A quiet row under the main card: «Επίπεδο: **Αρχάριος**» and a button «Αλλαγή επιπέδου» (`h-12`, outline). It opens `SkillLevelDialog.svelte` (props `{ open: $bindable }`): a dismissable dialog with the picker and `current` marked «Το επίπεδό σου». Without a stored level the row reads «Διάλεξε το επίπεδό σου». Picking saves at once and closes. It never touches progress.

### 1.5 Level-up offer

A lesson is **clean** when it was solved for real with a score of at least 80. Readings and guide tours do not count. The offer appears after **5** clean lessons at `new` and **12** at `beginner`, counted from when the level was chosen. «Όχι τώρα» waits for the same number again. Step 0 holds this logic: read `localProgress.levelUpOffer`.

`LevelUpBanner.svelte` shows on the home page only, never inside a lesson or as a popup.

> **Τα πας πολύ ωραία!**
> Έχεις κάνει ήδη {cleanLessons} ασκήσεις. Θέλεις να δεις και τα επόμενα μαθήματα; Ό,τι έχεις κάνει μένει.
> [ Ναι, δείξε μου ] [ Όχι τώρα ]

- «Ναι, δείξε μου» calls `setSkillLevel(offer)`. Then `role="status"`: «Έτοιμο! Τώρα βλέπεις περισσότερα μαθήματα.»
- «Όχι τώρα» calls `snoozeLevelUp()`. The banner closes with no further message.

### 1.6 Done when

- `trackEvent('level_selected')` fires on a pick in onboarding or the dialog, and `level_up` on «Ναι, δείξε μου».
- Unit: starter lesson is `<module>-guide` for each device; no group is lost by the split, at any level.
- e2e, static: device + `new` shows one main button and closed folds; reload keeps the level; «Παράλειψη» stores no `ilp-skill-v1`; a visitor with only `ilp-device-v1` and progress sees today's home page.
- e2e: 5 seeded clean lessons show the banner; «Όχι τώρα» hides it after reload too.
- Existing `e2e/home-ux.test.ts` passes unchanged.

---

## 2. Worker 2: wizard and spotlight

### 2.1 How the parts fit

`GuideLesson` stays as it is. The wizard is a smaller helper **inside** a normal lesson. It reuses `GuideSpotlight` (frame), `GuideEvent`/`GuideTask`/`taskMatches` (events) and `createGuideAudio` + `loadGuideClips('common')` (voice).

Small changes to existing files, all with defaults that keep today's behaviour:

```ts
// target.ts
export type TargetAttribute = 'data-guide' | 'data-wizard-target';
export function findTarget(root: ParentNode, target: string, attribute: TargetAttribute = 'data-guide'): HTMLElement | null;

// GuideSpotlight.svelte: new optional props
attribute?: TargetAttribute;           // default 'data-guide'
dim?: boolean;                         // default true; false = frame only, no dark cover
onBox?: (box: Box | null) => void;     // called wherever `box` is set
```

Add `'data-wizard-target'` to the `attributeFilter` of its `MutationObserver`.

### 2.2 Types and state machine

Appendix C has `types.ts`, `machine.ts` and `placeBubble.ts`. A step names a target, one shared voice line (`action`) and the event that completes it.

```mermaid
stateDiagram-v2
  [*] --> step
  step --> success: right action
  step --> step: right action on a quiet step
  step --> retry: "not quite" event
  retry --> step: line ends
  retry --> success: right action
  success --> step: line ends, more steps
  success --> closed: next action after the last step
  step --> closed: Κλείσιμο
```

### 2.3 `LessonWizard.svelte`

```ts
let {
	container, // positioned (`relative`) element that holds the targets
	steps,
	attribute = 'data-wizard-target',
	lessonId = null, // set = may open by itself, see below
	open = $bindable(false)
}: {
	container: HTMLElement | undefined;
	steps: readonly WizardStep[];
	attribute?: TargetAttribute;
	lessonId?: string | null;
	open?: boolean;
} = $props();

export function report(event: GuideEvent): void; // the lesson calls this
```

- **Opens by itself** once, only when the level is `new` and this lesson is not completed:

  ```ts
  let decided = false;
  $effect(() => {
  	if (decided || !lessonId || !localProgress.hydrated) return;
  	decided = true;
  	if (localProgress.skillLevel === 'new' && !localProgress.progress[lessonId]?.completed)
  		open = true;
  });
  ```

- When `open` becomes true, call `startWizard(steps)`. When the state reaches `closed`, set `open = false` and stop the audio. Stop it on destroy too.
- Render `<GuideSpotlight {container} {target} {attribute} dim={false} onBox={…} />` and a bubble placed with `placeBubble`. While there is no box, show the bubble at the bottom centre without an arrow.
- **Bubble:** `bg-card`, 2px `border-brand`, `rounded-[14px]`, `max-w-[20rem]`, `text-lg`, a small arrow at `arrowLeft`, `z-40`, `data-testid="wizard-bubble"`. Text in `aria-live="polite"`: `step.text ?? caption` during `step`, the clip caption otherwise.
- The bubble is `pointer-events-none`. Only its «Κλείσιμο» button takes clicks. It must never block the lesson.
- When a line ends (`onEnd` of `createGuideAudio`), call `lineEnded`. After the last step it does nothing: the closing line stays until the learner acts again or presses «Κλείσιμο».
- The wizard never takes keyboard focus, never changes the score and never moves the lesson on.

### 2.4 Shared voice lines

Add these sections to `docs/guides/common.script.md`. «Πολύ ωραία!» already exists as `common.done.1` to `.3`; reuse those.

| Id                           | Text                                                  |
| ---------------------------- | ----------------------------------------------------- |
| `common.wizard.press`        | [warm] Πατήστε εδώ.                                   |
| `common.wizard.double-press` | [warm] Πατήστε εδώ δύο φορές, γρήγορα.                |
| `common.wizard.right-press`  | [warm] Πατήστε εδώ, με το δεξί κουμπί του ποντικιού.  |
| `common.wizard.hover`        | [warm] Φέρτε το βελάκι εδώ, χωρίς να πατήσετε.        |
| `common.wizard.drag`         | [warm] Πιάστε το από εδώ και σύρετέ το.               |
| `common.wizard.drop`         | [warm] Αφήστε το εδώ.                                 |
| `common.wizard.type`         | [warm] Πατήστε εδώ και γράψτε.                        |
| `common.wizard.retry`        | [calm, kind] Δοκιμάστε ξανά, με την ησυχία σας.       |
| `common.wizard.finish`       | [warm, pleased] Πολύ ωραία! Συνεχίστε όπως το κάνατε. |

Nine recordings cover every lesson. A step that needs other words uses `text`. Then play no clip: only show the text, so that voice and screen never say different things. The learner's action moves it on.

### 2.5 Integration: `ClickLesson`

Skip the wizard when `theme === 'mixed'`, because the target changes type.

```svelte
const wizardSteps: WizardStep[] = [
	{ id: 'first', target: 'click-target', action: 'press', task: { type: 'target-hit' } }
];
let area = $state<HTMLElement>();
let wizard = $state<ReturnType<typeof LessonWizard>>();
let wizardOpen = $state(false);
// first line of handleTargetClick(), after the isComplete check:
wizard?.report({ type: 'target-hit' });

<div class="game-area relative …" bind:this={area}>
	<button data-wizard-target="click-target" …>
	<LessonWizard bind:this={wizard} bind:open={wizardOpen} container={area} steps={wizardSteps} lessonId={lesson.id} />
</div>
```

Next to the progress line, a button «Δείξτε μου πώς» (`min-h-12`, outline) sets `wizardOpen = true`.

### 2.6 Integration: `DragLesson`

Targets: `data-wizard-target={`piece-${piece.id}`}` and `data-wizard-target={`zone-${zone.id}`}`. Build the steps when the wizard opens, from the first piece not yet dropped:

```ts
[
	{
		id: 'pick',
		target: `piece-${p.id}`,
		action: 'drag',
		quiet: true,
		task: { type: 'drag-start', where: { pieceId: p.id } }
	},
	{
		id: 'drop',
		target: `zone-${p.target}`,
		action: 'drop',
		text: localize('Πιάστε το και αφήστε το εδώ.'),
		task: { type: 'dropped', where: { pieceId: p.id, ok: true } },
		retryOn: [{ type: 'dropped', where: { ok: false } }]
	}
];
```

- `pick` is `quiet`: with a «Μπράβο» there, the learner would hold the piece with nowhere to go.
- Report `drag-start` inside `setTimeout(…, 0)`. Changing the page during `dragstart` can cancel the drag in Chrome.
- Report `dropped` in `handleDrop`, in both branches. Keep the existing toasts.

### 2.7 Integration: Playground

Do this last, after the Playground is committed. Do not change its layout, copy or behaviour.

1. Put `data-wizard-target` on the parts below. Use the names in the table.
2. Call `wizard?.report(…)` where the Playground already handles that action.
3. Add one «Δείξτε μου πώς» button per area. No `lessonId`: here the wizard never opens by itself.

| Area     | `target`          | `action`      | Event to report                                   |
| -------- | ----------------- | ------------- | ------------------------------------------------- |
| Mouse    | `pg-click`        | `press`       | `{ type: 'pg-click' }`                            |
| Mouse    | `pg-double-click` | `doublePress` | `{ type: 'pg-double-click' }`                     |
| Mouse    | `pg-right-click`  | `rightPress`  | `{ type: 'pg-right-click' }`                      |
| Keyboard | `pg-text`         | `type`        | `{ type: 'pg-typed' }` when the text is not empty |
| Keyboard | `pg-key-Enter`    | `press`       | `{ type: 'pg-enter' }`                            |

```ts
const mouseSteps: WizardStep[] = [
	{ id: 'click', target: 'pg-click', action: 'press', task: { type: 'pg-click' } },
	{
		id: 'double',
		target: 'pg-double-click',
		action: 'doublePress',
		task: { type: 'pg-double-click' }
	},
	{ id: 'right', target: 'pg-right-click', action: 'rightPress', task: { type: 'pg-right-click' } }
];
```

Skip a row when the finished Playground has no such part. Leave out `rightPress` on a touch screen.

### 2.8 Done when

- Unit: machine transitions, including an action done during «Μπράβο»; every `WIZARD_CLIPS` value exists in `allClips()`; bubble never overlaps the target when there is room on either side.
- Component: `findTarget` with each attribute; the lesson target stays clickable under an open wizard.
- `ClickLesson` with level `new` opens the wizard; with `familiar` it does not; both report the same score.
- e2e: in the Playground, «Δείξτε μου πώς» walks through the mouse steps, and `ilp-progress-v1` stays empty.
- `GuideLesson` tests pass unchanged.

---

## 3. Worker 3: helper insights on `/synergos`

The page keeps its order: title, **the one activity**, then the new section, then «Όλη η πρόοδος». Do not change the hero, its text or `pickTogetherActivity`.

### 3.1 Data

`computeHelperInsights` is in appendix D. In `+page.ts` add a flat `insightLessons: InsightLesson[]`, from `listEnabledModules` and `listEnabledLessonSummariesForModule`, in curriculum order. Call it with `skipId = activity?.lesson.id`, so the hero's lesson is not repeated.

| Shown as stuck, in this order | Rule                                                    |
| ----------------------------- | ------------------------------------------------------- |
| `unfinished`                  | tried at least once, restarted, not finished            |
| `low-score`                   | score under 50, or at least 2 attempts and under 70     |
| `guide-unknown`               | answered «Δεν το ξέρω» or «Παράλειψη», not solved since |

At most three lessons. Real struggle comes before skipped guide items, because one guide can produce ten of those.

Render `HelperInsights.svelte` only when `IS_STATIC_SITE`. It replaces the sentence «Έχει ολοκληρώσει …» there. The server build keeps the sentence.

### 3.2 Layout and copy

**Heading:** «Πώς τα πάει». A `<dl>`, two columns on a phone and four from `sm`. Plain numbers, no charts.

| Label            | Value                                                       | When empty         |
| ---------------- | ----------------------------------------------------------- | ------------------ |
| Μαθήματα         | `12 από 256`                                                | `0 από 256`        |
| Μέσο σκορ        | `84%`                                                       | leave the item out |
| Χρόνος εξάσκησης | `1 ώρα και 20 λεπτά`; under a minute `λιγότερο από 1 λεπτό` | leave the item out |
| Τελευταία φορά   | `describeGap(wholeDaysBetween(lastActiveAt, new Date()))`   | leave the item out |

**Heading:** «Πού χρειάζεται βοήθεια», then «Τι να δείτε μαζί σε 5 λεπτά». Each stuck lesson is a card: title, reason, one advice line, button.

| Reason                   | Text                                                |
| ------------------------ | --------------------------------------------------- |
| `unfinished`             | Το ξεκίνησε ξανά, αλλά δεν το ολοκλήρωσε.           |
| `low-score`, 2+ attempts | Το έχει δοκιμάσει {n} φορές και ακόμα δυσκολεύεται. |
| `low-score`, 1 attempt   | Το δοκίμασε μία φορά και δυσκολεύτηκε.              |
| `guide-unknown`          | Στον οδηγό είπε ότι δεν το ξέρει ακόμα.             |

Button: «Δείτε το μαζί» (`h-14`), linking to the lesson as the hero does.

`helperAdvice.ts` exports `adviceFor(lessonType: string): string`:

| Lesson type                                                                             | Advice                                                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `click`, `hover`, `double-click`, `right-click`, `drag`, `scroll`                       | Αφήστε το χέρι να ξεκουραστεί στο τραπέζι. Πρώτα αργά, μετά πιο γρήγορα. |
| `typing`, `keyboard-action`                                                             | Πείτε το πλήκτρο με το όνομά του και αφήστε χρόνο να το βρει.            |
| `desktop-simulation`, `browser`, `mac-simulation`, `file-explorer`, `window-management` | Ρωτήστε «τι βλέπεις στην οθόνη;» πριν πείτε πού να πατήσει.              |
| `mobile-sim`, `mobile-tap`                                                              | Το κινητό το κρατάει όποιος μαθαίνει. Εσείς βοηθάτε μόνο με λόγια.       |
| `gov-simulation`, `health-simulation`                                                   | Θυμίστε ότι είναι άσκηση: κανένα στοιχείο δεν στέλνεται πουθενά.         |
| `quiz`, `scam-spotter`                                                                  | Διαβάστε το μαζί δυνατά και ρωτήστε «τι σου φαίνεται περίεργο;».         |
| anything else                                                                           | Κάντε το μαζί μία φορά και μετά αφήστε να το ξανακάνει χωρίς βοήθεια.    |

**States**

- Progress exists, nothing stuck: «Δεν βλέπουμε κάπου δυσκολία. Συνεχίστε με το μάθημα που προτείνουμε πιο πάνω.»
- No progress at all: show only «Δεν υπάρχει ακόμα πρόοδος σε αυτή τη συσκευή. Ανοίξτε τη σελίδα στη συσκευή όπου γίνονται τα μαθήματα.»
- While `!hydrated`: render nothing, so the empty message does not flash.

### 3.3 Done when

- Unit: old rows without `durationMs`, `attempts` or `score` do not crash or show `NaN`; each reason; order; the limit of three; `skipId`; a guide-marked lesson does not affect the average.
- e2e, static, seeded storage: the hero comes first; the button opens the right lesson; the empty state shows on fresh storage.
- Printing still gives the full report.

---

## 4. Worker 4: practice time, share and challenge

### 4.1 Practice time in `LessonRunner`

Use `ActiveClock` (appendix E). It has no timer and nothing on screen: the project has no time pressure, and `no-time-pressure.svelte.test.ts` guards that.

- `restartClock()` = `clock.reset(); clock.touch();`. Call it in `onMount`, `arrive()` and `handleRetry()`.
- Call `clock.touch()` in `onStagePointerUp` and `onStageKeyDown`.
- `<svelte:document onvisibilitychange>`: hidden → `pause()`, visible → `touch()`.
- In `handleLessonComplete`, after the lesson id check: `const ms = clock.take(); lastRunSec = Math.round(ms / 1000);`. In the static branch call `recordCompletion(lessonId, score, ms)`.
- In the static branch of `handleRetry`, replace `removeProgress` with `localProgress.restart(lessonId)`.

`durationMs` is the total over all attempts. The share text uses `lastRunSec`, the last run only.

### 4.2 The link

`https://<site>/challenge?challenge=1.module1-lesson2.90.45.zpzOsc-Bzq_OsQ`

The format is `1.<lessonId>.<score>.<seconds>[.<name as base64url>]`. The codec is in appendix E.

- The lesson id must also exist in the catalogue. Module, lesson key and title come from the catalogue, never from the URL.
- A name may hold only letters, spaces, hyphen and apostrophe, up to 20. A link or a phone number cannot pass as a name. A bad name is dropped and the invitation still opens.
- Render everything as text. Never `{@html}`.

### 4.3 `ShareChallenge.svelte`

```ts
let {
	lessonId,
	lessonTitle,
	score,
	durationSec
}: {
	lessonId: string;
	lessonTitle: string;
	score: number;
	durationSec: number;
} = $props();
```

Where it appears:

- In the result window of `LessonRunner`, under the buttons, when `IS_STATIC_SITE && isSuccess` and the lesson is not `guide` or `reading`. «Επόμενο Μάθημα» stays the main action and keeps the focus.
- On `/apates`, under the «Μπράβο!» message, with `durationSec: 0`. Keep the finished exercise's index in its own variable: `handleBack` clears `selected`.

It starts as one quiet button: «Στείλ' το σε κάποιον». Pressing it opens the panel **in place**, not as a dialog. A dialog would sit behind the result window and break in full screen.

> Το όνομά σου (αν θέλεις) [ input, `maxlength=20`, `autocomplete="given-name"` ]
> _preview of the message_
> [ Αποστολή ] when `navigator.share` exists, else [ WhatsApp ] [ Viber ]
> [ Αντιγραφή ]

| Action       | How                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Αποστολή     | `navigator.share({ text, url })`; ignore `AbortError`, on another error show WhatsApp and Viber                                  |
| WhatsApp     | `https://wa.me/?text=` + `encodeURIComponent(text + '\n' + url)`, new tab, `rel="noopener"`                                      |
| Viber        | `viber://forward?text=` + the same text                                                                                          |
| Αντιγραφή    | `navigator.clipboard.writeText`; then «Αντιγράφηκε! Τώρα κάνε επικόλληση στο μήνυμά σου.» in `role="status"`; it stays on screen |
| Copy blocked | a read-only text box with the message selected: «Πάτησε παρατεταμένα και διάλεξε Αντιγραφή.»                                     |

Message, from `shareText()`:

- «Έκανα το μάθημα «Απλό κλικ» σε 45 δευτερόλεπτα — δοκίμασέ το κι εσύ!»
- Time unknown or over ten minutes: «Έκανα το μάθημα «Απλό κλικ» — δοκίμασέ το κι εσύ!»

Each action calls `trackEvent('share_challenge', { channel })` with `share`, `whatsapp`, `viber` or `copy`. The message never states the score. «Αντιγραφή» must be the last control in the panel: `trapTab` in `LessonRunner` looks only at buttons and links, so an input at the end would let the focus escape.

### 4.4 `/challenge`

`+page.ts` returns `lessons: { id, moduleId, lessonKey, titleKey, lessonType }[]` for all enabled lessons. Decode in the browser only.

| State                          | Content                                                                                                                                                                          |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading, prerendered           | «Ανοίγουμε την πρόσκληση…»                                                                                                                                                       |
| Valid                          | **Κάποιος σε προσκάλεσε να δοκιμάσεις αυτό το μάθημα!** · «{title}» · «Κάν' το με την ησυχία σου. Δεν χρειάζεται λογαριασμός και δεν μετράει ο χρόνος.» · [ **Ας το δοκιμάσω** ] |
| Valid with a name              | adds the line «Πρόσκληση από: Μαρία»                                                                                                                                             |
| Already completed here         | «Το έχεις ήδη κάνει. Θέλεις να το ξανακάνεις;» · [ **Ναι, ξανά** ] · Πίσω στην αρχική                                                                                            |
| Needs a mouse, opened by touch | «Αυτό το μάθημα γίνεται με ποντίκι ή πληκτρολόγιο. Άνοιξε τον ίδιο σύνδεσμο σε υπολογιστή.» · [ **Δοκίμασε την «Απάτη ή Όχι;»** ] · Άνοιγμα έτσι κι αλλιώς                       |
| Damaged or unknown             | «Ο σύνδεσμος δεν άνοιξε σωστά. Δεν πειράζει, μπορείς να ξεκινήσεις από εδώ.» · [ **Δες τα μαθήματα** ]                                                                           |

- The mouse state matters: most links are opened from Viber on a phone. It applies when `matchMedia('(pointer: coarse)')` matches and no fine pointer exists (`(any-pointer: fine)`), for types `hover`, `double-click`, `right-click`, `drag`, `typing`, `keyboard-action`, `desktop-simulation`, `mac-simulation`, `window-management`, `file-explorer`, `browser`.
- The sender's score and time are in the link, but the page does not show them. Comparing results would make it a contest.
- Once decoded, remove the parameter from the address bar with `replaceState(resolve('/challenge'), {})`. Add `<link rel="canonical">` to the bare `/challenge` address, so that a page-view counter does not record the sender's name.
- `<svelte:head>`: title and `og:title` «Μια πρόσκληση για σένα», `og:description` «Ένα μικρό μάθημα για υπολογιστή και κινητό. Δωρεάν, χωρίς λογαριασμό.», `robots` `noindex`.

### 4.5 Done when

- Unit: every enabled lesson id survives encode and decode; bad version, score 101, 3601 seconds, 300 characters, `<b>`, broken base64 are handled; a long pause counts as at most one minute.
- `LessonRunner`: completing saves `durationMs`; «Δοκίμασε ξανά» then completing gives `attempts: 2`; all existing tests pass; Tab stays inside the result window with the share panel open.
- e2e, static, fresh storage: a valid link shows the invitation with no onboarding, and the button opens the lesson; a damaged link shows the friendly message.

---

## 5. Integration (orchestrator)

**Commands for workers:** run only your own test files, for example `bunx vitest run --project server src/lib/homeLevel.test.ts` (`--project client` for `*.svelte.test.ts`). `bun run check` may show errors in another worker's unfinished files: report only your own. `IS_STATIC_SITE` is false in unit tests, so mock `$lib/runtimeConfig` or cover it in e2e. Do not run builds or e2e: they share `static-site/`.

**After all four are in:**

1. `bun run check`, `bun run lint` and `bun run test:unit --run`.
2. `bun run build:static && bun run check:greek-static`.
3. New e2e: `E2E_STATIC=1 bunx playwright test e2e/skill-level.test.ts e2e/wizard.test.ts e2e/helper-insights.test.ts e2e/challenge.test.ts`.
4. Existing e2e on the server build. The new files need `test.skip(process.env.E2E_STATIC !== '1')`, because CI runs the whole folder without it.
5. Delete `removeProgress` from `localProgress.svelte.ts` if nothing uses it. Update `README.md` and `docs/FEATURES.md`.
6. Privacy page: add the level and the sharing name to «Τι μένει στη συσκευή σας», and say that a shared link carries the lesson, score, time and the name, if one was typed. If analytics is switched on, its sentence «δεν χρησιμοποιεί … εργαλεία ανάλυσης επισκεπτών» is no longer true.
7. By hand, at 360px with larger text: onboarding, home at each level, result window with the share panel open, `/challenge`.

**Not in this phase:** sync between devices, accounts, a leaderboard, replies to a challenge, wizard steps for other lesson types, the new recordings.

**For the owner to confirm:** the level-up limits (5 and 12), and the time in the share message. The brief asks for it, but the 65+ guide advises against timing performance. This design softens it: no clock on screen, and the recipient's page does not show it. Dropping it means passing `0` to `shareText`.

---

## Appendix A: `src/lib/localProgress.svelte.ts` (Step 0)

```diff
--- a/src/lib/localProgress.svelte.ts
+++ b/src/lib/localProgress.svelte.ts
@@ -17,21 +17,71 @@
 	completedAt?: string | number | null;
 	lastAttemptAt?: string | number | null;
 	source?: 'guide' | null;
+	/** Active practice time over all attempts. Missing on rows saved before phase 2. */
+	durationMs?: number;
+	/** The learner answered «Δεν το ξέρω» / «Παράλειψη» in a guide and has not solved it since. */
+	guideUnknown?: true;
+};
+
+export type SkillLevel = 'new' | 'beginner' | 'familiar';
+
+/** Value of `ilp-skill-v1`. The two counters drive the level-up offer; no clock is involved. */
+export type StoredSkill = {
+	level: SkillLevel;
+	/** Clean lessons at the moment the level was chosen. */
+	cleanAtSet: number;
+	/** Clean lessons when «Όχι τώρα» was last pressed. */
+	snoozedAtClean: number | null;
 };

 export type GuideAnswer = 'known' | 'unknown';

 export const PROGRESS_STORAGE_KEY = 'ilp-progress-v1';
 export const DEVICE_STORAGE_KEY = 'ilp-device-v1';
+export const SKILL_STORAGE_KEY = 'ilp-skill-v1';
+
+export const CLEAN_SCORE = 80;
+export const LEVEL_UP_AFTER = { new: 5, beginner: 12 } as const;
+
+/** Readings and guide tours always report 100, so they say nothing about skill. */
+export function isPracticeLesson(lessonId: string): boolean {
+	return !lessonId.startsWith('read-') && !lessonId.endsWith('-guide');
+}
+
+export function countCleanLessons(map: Record<string, LocalProgressEntry>): number {
+	return Object.entries(map).filter(
+		([id, e]) =>
+			isPracticeLesson(id) && e.completed && e.source !== 'guide' && (e.score ?? 0) >= CLEAN_SCORE
+	).length;
+}
+
+/** What the UI adapts to. Learners from before phase 2 keep the full home page. */
+export function effectiveSkillLevel(
+	skill: StoredSkill | null,
+	map: Record<string, LocalProgressEntry>
+): SkillLevel {
+	if (skill) return skill.level;
+	return Object.values(map).some((e) => e.completed) ? 'familiar' : 'beginner';
+}
+
+/** The level to offer now, or null. Never offers when no level was chosen. */
+export function levelUpOffer(skill: StoredSkill | null, clean: number): SkillLevel | null {
+	if (!skill || skill.level === 'familiar') return null;
+	const since = clean - Math.max(skill.cleanAtSet, skill.snoozedAtClean ?? 0);
+	if (since < LEVEL_UP_AFTER[skill.level]) return null;
+	return skill.level === 'new' ? 'beginner' : 'familiar';
+}

 /** Pure reducer so the sync rules can be unit-tested without a browser. */
 export function applyCompletion(
 	map: Record<string, LocalProgressEntry>,
 	lessonId: string,
 	score: number,
-	now: string
+	now: string,
+	durationMs = 0
 ): Record<string, LocalProgressEntry> {
 	const previous = map[lessonId];
+	const total = (previous?.durationMs ?? 0) + Math.max(0, Math.round(durationMs));
 	return {
 		...map,
 		[lessonId]: {
@@ -41,6 +91,30 @@
 			attempts: (previous?.attempts ?? 0) + 1,
 			completedAt: now,
 			lastAttemptAt: now,
+			source: null,
+			...(total > 0 && { durationMs: total })
+		}
+	};
+}
+
+/**
+ * «Δοκίμασε ξανά»: the lesson is open again, but what it took so far stays.
+ * Deleting the row, as before, hid every struggling learner from the helper page.
+ */
+export function applyRestart(
+	map: Record<string, LocalProgressEntry>,
+	lessonId: string
+): Record<string, LocalProgressEntry> {
+	const previous = map[lessonId];
+	if (!previous) return map;
+	return {
+		...map,
+		[lessonId]: {
+			...previous,
+			completed: false,
+			score: null,
+			stars: null,
+			completedAt: null,
 			source: null
 		}
 	};
@@ -49,7 +123,8 @@
 /**
  * Guide answers follow the server rule: «Το ξέρω» marks a not-yet-completed
  * exercise as completed with source 'guide'; «Δεν το ξέρω» takes back only
- * guide-marked rows. A lesson solved for real is never touched.
+ * guide-marked rows and leaves a `guideUnknown` note for the helper page.
+ * A lesson solved for real is never touched.
  */
 export function applyGuideAnswerMap(
 	map: Record<string, LocalProgressEntry>,
@@ -61,14 +136,17 @@
 		const existing = next[lessonId];
 		if (kind === 'known') {
 			if (existing?.completed && existing.source !== 'guide') continue;
+			const row = { ...existing, completed: true, completedAt: now, source: 'guide' as const };
+			delete row.guideUnknown;
+			next[lessonId] = row;
+		} else if (!existing?.completed || existing.source === 'guide') {
 			next[lessonId] = {
-				...existing,
-				completed: true,
-				completedAt: now,
-				source: 'guide'
+				completed: false,
+				guideUnknown: true,
+				...(existing?.attempts && { attempts: existing.attempts }),
+				...(existing?.lastAttemptAt && { lastAttemptAt: existing.lastAttemptAt }),
+				...(existing?.durationMs && { durationMs: existing.durationMs })
 			};
-		} else if (existing?.source === 'guide') {
-			delete next[lessonId];
 		}
 	}
 	return next;
@@ -88,16 +166,45 @@
 	return raw === 'windows' || raw === 'mac' || raw === 'android' || raw === 'iphone' ? raw : null;
 }

+export function parseStoredSkill(raw: string | null): StoredSkill | null {
+	if (!raw) return null;
+	try {
+		const p = JSON.parse(raw);
+		if (p?.level !== 'new' && p?.level !== 'beginner' && p?.level !== 'familiar') return null;
+		const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : null);
+		return {
+			level: p.level,
+			cleanAtSet: count(p.cleanAtSet) ?? 0,
+			snoozedAtClean: count(p.snoozedAtClean)
+		};
+	} catch {
+		return null;
+	}
+}
+
 class LocalProgressStore {
 	progress = $state<Record<string, LocalProgressEntry>>({});
 	preferredDevice = $state<PreferredDevice | null>(null);
+	skill = $state<StoredSkill | null>(null);
 	hydrated = $state(false);

+	/** Practice lessons solved with a good score. */
+	get cleanLessons(): number {
+		return countCleanLessons(this.progress);
+	}
+	get skillLevel(): SkillLevel {
+		return effectiveSkillLevel(this.skill, this.progress);
+	}
+	get levelUpOffer(): SkillLevel | null {
+		return levelUpOffer(this.skill, this.cleanLessons);
+	}
+
 	init(): void {
 		if (!browser || this.hydrated) return;
 		try {
 			this.progress = parseStoredProgress(localStorage.getItem(PROGRESS_STORAGE_KEY));
 			this.preferredDevice = parseStoredDevice(localStorage.getItem(DEVICE_STORAGE_KEY));
+			this.skill = parseStoredSkill(localStorage.getItem(SKILL_STORAGE_KEY));
 		} catch {
 			// Storage blocked: the session still works, just without persistence.
 		}
@@ -123,8 +230,38 @@
 		}
 	}

-	recordCompletion(lessonId: string, score: number): void {
-		this.progress = applyCompletion(this.progress, lessonId, score, new Date().toISOString());
+	private saveSkill(skill: StoredSkill): void {
+		this.skill = skill;
+		if (!browser) return;
+		try {
+			localStorage.setItem(SKILL_STORAGE_KEY, JSON.stringify(skill));
+		} catch {
+			// ignore
+		}
+	}
+
+	setSkillLevel(level: SkillLevel): void {
+		this.saveSkill({ level, cleanAtSet: this.cleanLessons, snoozedAtClean: null });
+	}
+
+	/** «Όχι τώρα»: ask again only after the same number of further clean lessons. */
+	snoozeLevelUp(): void {
+		if (this.skill) this.saveSkill({ ...this.skill, snoozedAtClean: this.cleanLessons });
+	}
+
+	recordCompletion(lessonId: string, score: number, durationMs = 0): void {
+		this.progress = applyCompletion(
+			this.progress,
+			lessonId,
+			score,
+			new Date().toISOString(),
+			durationMs
+		);
+		this.persist();
+	}
+
+	restart(lessonId: string): void {
+		this.progress = applyRestart(this.progress, lessonId);
 		this.persist();
 	}

@@ -144,6 +281,8 @@
 	clear(): void {
 		this.progress = {};
 		this.persist();
+		// The level stays; its counters start again with the progress they count.
+		if (this.skill) this.saveSkill({ ...this.skill, cleanAtSet: 0, snoozedAtClean: null });
 	}

 	setDevice(device: PreferredDevice | null): void {
```

## Appendix B: `src/lib/homeLevel.ts` (Worker 1)

```ts
import type { GroupedModules, ModuleDevice } from './config/moduleOrganization';
import { pickModuleNextLesson } from './config/moduleOrganization';
import type { SkillLevel } from './localProgress.svelte';
import type { ResumeLesson } from './resume';

const BEGINNER_CATEGORIES = new Set(['basics', 'windows', 'mac', 'mobile', 'security']);

/** Which module groups stay open on the home page. Nothing is ever dropped, only folded. */
export function splitGroupsForLevel<M extends { id: string }>(
	groups: GroupedModules<M>[],
	level: SkillLevel
): { open: GroupedModules<M>[]; folded: GroupedModules<M>[] } {
	if (level === 'familiar') return { open: groups, folded: [] };
	if (level === 'new') return { open: [], folded: groups };
	const isOpen = (g: GroupedModules<M>) => BEGINNER_CATEGORIES.has(g.category?.id ?? '');
	return { open: groups.filter(isOpen), folded: groups.filter((g) => !isOpen(g)) };
}

const STARTER_MODULES: Record<ModuleDevice, string[]> = {
	windows: ['module1', 'module2', 'module3'],
	mac: ['module1', 'module2', 'mac'],
	android: ['android'],
	iphone: ['iphone']
};

/** One lesson for a `'new'` learner: the module's guide first, then its practice. No theory. */
export function pickStarterLesson(
	lessons: readonly ResumeLesson[],
	progress: Readonly<Record<string, { completed?: boolean } | undefined>>,
	device: ModuleDevice | null
): ResumeLesson | null {
	for (const moduleId of STARTER_MODULES[device ?? 'windows']) {
		const own = lessons.filter((l) => l.moduleId === moduleId && !l.id.startsWith('read-'));
		const guide = own.find((l) => l.id === `${moduleId}-guide`);
		if (guide && !progress[guide.id]?.completed) return guide;
		const next = pickModuleNextLesson(
			moduleId,
			own.filter((l) => l !== guide),
			progress
		);
		if (next) return next;
	}
	return null;
}
```

## Appendix C: wizard (Worker 2)

`src/lib/wizard/types.ts`

```ts
import type { GuideTask } from '$lib/guides/types';

/** Shared spoken lines. Every id is a `## id` in docs/guides/common.script.md. */
export const WIZARD_CLIPS = {
	press: 'common.wizard.press', // Πατήστε εδώ.
	doublePress: 'common.wizard.double-press', // Πατήστε εδώ δύο φορές, γρήγορα.
	rightPress: 'common.wizard.right-press', // Πατήστε εδώ με το δεξί κουμπί.
	hover: 'common.wizard.hover', // Φέρτε το βελάκι εδώ, χωρίς να πατήσετε.
	drag: 'common.wizard.drag', // Πιάστε το από εδώ και σύρετέ το.
	drop: 'common.wizard.drop', // Αφήστε το εδώ.
	type: 'common.wizard.type', // Πατήστε εδώ και γράψτε.
	retry: 'common.wizard.retry', // Δοκιμάστε ξανά, με την ησυχία σας.
	finish: 'common.wizard.finish' // Αυτό ήταν! Συνεχίστε μόνοι σας.
} as const;

export type WizardAction = Exclude<keyof typeof WIZARD_CLIPS, 'retry' | 'finish'>;

export interface WizardStep {
	id: string;
	/** Value of `data-wizard-target` (or `data-guide`, see `attribute` on LessonWizard). */
	target: string;
	/** Picks the shared voice line. */
	action: WizardAction;
	/** On-screen text when the shared caption is too general. Shown, never spoken. */
	text?: string;
	/** The step is done when this is reported. Matched with `taskMatches`. */
	task: GuideTask;
	/** Go straight to the next step, without «Μπράβο» (picking a piece up, before dropping it). */
	quiet?: boolean;
	/** Reported events that mean "not quite": shows the calm retry line. */
	retryOn?: GuideTask[];
}
```

`src/lib/wizard/machine.ts`

```ts
import { COMMON_CLIPS, taskMatches, type GuideEvent } from '$lib/guides/types';
import { WIZARD_CLIPS, type WizardStep } from './types';

/** Plain data, like guides/machine.ts: a transition that does not apply returns the same object. */
export interface WizardState {
	steps: readonly WizardStep[];
	index: number;
	phase: 'step' | 'retry' | 'success' | 'closed';
	clip: string | null;
}

const atStep = (steps: readonly WizardStep[], index: number): WizardState => ({
	steps,
	index,
	phase: 'step',
	clip: WIZARD_CLIPS[steps[index].action]
});

export function startWizard(steps: readonly WizardStep[]): WizardState {
	return steps.length ? atStep(steps, 0) : { steps, index: 0, phase: 'closed', clip: null };
}

/** Something happened in the lesson. */
export function report(s: WizardState, event: GuideEvent): WizardState {
	if (s.phase === 'success') {
		// The last line stays on screen until the learner carries on or closes it.
		if (s.index === s.steps.length - 1) return closeWizard(s);
		// A quick learner does the next thing while «Μπράβο» still plays.
		const ahead = report(atStep(s.steps, s.index + 1), event);
		return ahead.phase === 'success' || ahead.index > s.index + 1 ? ahead : s;
	}
	if (s.phase !== 'step' && s.phase !== 'retry') return s;
	const step = s.steps[s.index];
	if (taskMatches(step.task, event)) {
		const last = s.index === s.steps.length - 1;
		if (step.quiet && !last) return atStep(s.steps, s.index + 1);
		const clip = last ? WIZARD_CLIPS.finish : COMMON_CLIPS.done[s.index % COMMON_CLIPS.done.length];
		return { ...s, phase: 'success', clip };
	}
	if (s.phase === 'step' && step.retryOn?.some((t) => taskMatches(t, event)))
		return { ...s, phase: 'retry', clip: WIZARD_CLIPS.retry };
	return s;
}

/** The current line was heard or read. The last line waits for the learner. */
export function lineEnded(s: WizardState): WizardState {
	if (s.phase === 'retry') return atStep(s.steps, s.index);
	if (s.phase !== 'success' || s.index === s.steps.length - 1) return s;
	return atStep(s.steps, s.index + 1);
}

export function closeWizard(s: WizardState): WizardState {
	return s.phase === 'closed' ? s : { ...s, phase: 'closed', clip: null };
}
```

`src/lib/wizard/placeBubble.ts`

```ts
export type Box = { top: number; left: number; width: number; height: number };
export type Placement = { side: 'below' | 'above'; top: number; left: number; arrowLeft: number };

/** Puts the bubble under the target, or over it when there is no room; never on top of it. */
export function placeBubble(
	target: Box,
	container: { width: number; height: number },
	bubble: { width: number; height: number },
	gap = 16
): Placement {
	const below = container.height - (target.top + target.height) - gap;
	const above = target.top - gap;
	const side = below >= bubble.height || below >= above ? 'below' : 'above';
	const center = target.left + target.width / 2;
	const maxLeft = Math.max(8, container.width - bubble.width - 8);
	const left = Math.min(Math.max(8, center - bubble.width / 2), maxLeft);
	return {
		side,
		top: side === 'below' ? target.top + target.height + gap : target.top - gap - bubble.height,
		left,
		arrowLeft: Math.min(Math.max(20, center - left), bubble.width - 20)
	};
}
```

## Appendix D: `src/lib/helperInsights.ts` (Worker 3)

```ts
import { isPracticeLesson, type LocalProgressEntry } from './localProgress.svelte';

export type InsightLesson = {
	id: string;
	moduleId: string;
	lessonKey: string;
	titleKey: string;
	lessonType: string;
};
export type StuckReason = 'unfinished' | 'low-score' | 'guide-unknown';
export type StuckLesson = { lesson: InsightLesson; reason: StuckReason; attempts: number };
export type HelperInsights = {
	completed: number;
	total: number;
	/** Mean score of solved practice lessons; null when there is none. */
	averageScore: number | null;
	/** Null until at least one timed lesson exists. */
	practiceMs: number | null;
	lastActiveAt: Date | null;
	/** Most useful first, at most three. */
	stuck: StuckLesson[];
};

export const LOW_SCORE = 70;
const RANK: Record<StuckReason, number> = { unfinished: 0, 'low-score': 1, 'guide-unknown': 2 };

function stuckReason(e: LocalProgressEntry): StuckReason | null {
	const attempts = e.attempts ?? 0;
	if (!e.completed && attempts >= 1) return 'unfinished';
	if (e.completed && e.source !== 'guide' && typeof e.score === 'number') {
		// Under 50 the lesson itself says "not completed successfully": once is enough.
		if (e.score < 50 || (attempts >= 2 && e.score < LOW_SCORE)) return 'low-score';
	}
	return !e.completed && e.guideUnknown ? 'guide-unknown' : null;
}

/** `lessons`: enabled lessons in curriculum order. `skipId`: already offered in the hero. */
export function computeHelperInsights(
	lessons: readonly InsightLesson[],
	progress: Readonly<Record<string, LocalProgressEntry>>,
	skipId: string | null = null
): HelperInsights {
	const scores: number[] = [];
	const stuck: StuckLesson[] = [];
	let completed = 0;
	let practiceMs = 0;
	let last = 0;
	for (const lesson of lessons) {
		const e = progress[lesson.id];
		if (!e) continue;
		if (e.completed) completed++;
		if (e.completed && e.source !== 'guide' && isPracticeLesson(lesson.id) && e.score != null)
			scores.push(e.score);
		practiceMs += e.durationMs ?? 0;
		for (const at of [e.completedAt, e.lastAttemptAt]) {
			const t = at == null ? NaN : new Date(at).getTime();
			if (t > last) last = t;
		}
		const reason = stuckReason(e);
		if (reason && lesson.id !== skipId) stuck.push({ lesson, reason, attempts: e.attempts ?? 0 });
	}
	// Array.sort is stable, so equal rows stay in curriculum order.
	stuck.sort((a, b) => RANK[a.reason] - RANK[b.reason] || b.attempts - a.attempts);
	return {
		completed,
		total: lessons.length,
		averageScore: scores.length
			? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
			: null,
		practiceMs: practiceMs > 0 ? practiceMs : null,
		lastActiveAt: last ? new Date(last) : null,
		stuck: stuck.slice(0, 3)
	};
}
```

## Appendix E: time and challenge (Worker 4)

`src/lib/lessons/activeClock.ts`

```ts
/**
 * How long somebody really practised. No timer runs and nothing is shown: every
 * input adds the time since the previous one, and a long pause (a phone call,
 * a coffee) counts as at most `MAX_GAP_MS`.
 */
export const MAX_GAP_MS = 60_000;

export class ActiveClock {
	private total = 0;
	private last: number | null = null;
	constructor(private now: () => number = () => performance.now()) {}

	/** First call starts the clock; later calls add the time since the last one. */
	touch(): void {
		const t = this.now();
		if (this.last !== null) this.total += Math.min(t - this.last, MAX_GAP_MS);
		this.last = t;
	}
	/** Tab hidden: the time until the next touch does not count. */
	pause(): void {
		if (this.last === null) return;
		this.touch();
		this.last = null;
	}
	/** Reads the total and starts from zero. */
	take(): number {
		if (this.last !== null) this.touch();
		const ms = Math.round(this.total);
		this.reset();
		return ms;
	}
	reset(): void {
		this.total = 0;
		this.last = null;
	}
}
```

`src/lib/challenge/codec.ts`

```ts
/** One shared result. Everything here came from a URL once decoded: trust nothing else. */
export interface ChallengePayload {
	lessonId: string;
	/** 0-100 */
	score: number;
	/** 0 = not known */
	durationSec: number;
	/** First name the sender typed, or null. */
	from: string | null;
}

export const CHALLENGE_PARAM = 'challenge';
const MAX_SEC = 3600;

/** Letters, spaces, hyphen, apostrophe: no digits, dots or slashes, so never a link or a phone number. */
export function cleanName(raw: string): string | null {
	const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
	return /^\p{L}[\p{L}\p{M} '’-]{0,19}$/u.test(name) ? name : null;
}

const toB64 = (s: string) =>
	btoa(String.fromCharCode(...new TextEncoder().encode(s)))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
const fromB64 = (s: string) =>
	new TextDecoder('utf-8', { fatal: true }).decode(
		Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
	);

/** `1.<lessonId>.<score>.<sec>[.<name as base64url>]`, about 25-70 characters. */
export function encodeChallenge(p: ChallengePayload): string {
	const score = Math.min(100, Math.max(0, Math.round(p.score)));
	const sec = Math.min(MAX_SEC, Math.max(0, Math.round(p.durationSec)));
	const name = p.from ? cleanName(p.from) : null;
	return ['1', p.lessonId, score, sec, ...(name ? [toB64(name)] : [])].join('.');
}

/** Null for anything malformed. The caller must still look `lessonId` up in the catalogue. */
export function decodeChallenge(raw: string | null): ChallengePayload | null {
	if (!raw || raw.length > 250) return null;
	const m = /^1\.([A-Za-z0-9_-]{1,64})\.(\d{1,3})\.(\d{1,4})(?:\.([A-Za-z0-9_-]*))?$/.exec(raw);
	if (!m) return null;
	const score = Number(m[2]);
	const durationSec = Number(m[3]);
	if (score > 100 || durationSec > MAX_SEC) return null;
	let from: string | null = null;
	try {
		from = m[4] ? cleanName(fromB64(m[4])) : null;
	} catch {
		// A damaged name does not spoil the invitation.
	}
	return { lessonId: m[1], score, durationSec, from };
}
```

`src/lib/challenge/shareText.ts`

```ts
import { localize } from '$lib/i18n/ui';

/** «45 δευτερόλεπτα», «3 λεπτά». Null when unknown or over ten minutes: then nothing is said. */
export function shareDuration(sec: number): string | null {
	if (sec <= 0 || sec > 600) return null;
	if (sec === 1) return localize('1 δευτερόλεπτο', '1 second');
	if (sec < 60) return localize(`${sec} δευτερόλεπτα`, `${sec} seconds`);
	const min = Math.round(sec / 60);
	return min === 1 ? localize('1 λεπτό', '1 minute') : localize(`${min} λεπτά`, `${min} minutes`);
}

export function shareText(lessonTitle: string, durationSec: number): string {
	const time = shareDuration(durationSec);
	return time
		? localize(
				`Έκανα το μάθημα «${lessonTitle}» σε ${time} — δοκίμασέ το κι εσύ!`,
				`I did the lesson "${lessonTitle}" in ${time} — try it too!`
			)
		: localize(
				`Έκανα το μάθημα «${lessonTitle}» — δοκίμασέ το κι εσύ!`,
				`I did the lesson "${lessonTitle}" — try it too!`
			);
}
```
