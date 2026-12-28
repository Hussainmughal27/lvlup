# ATROVA

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Phase 3 Additions
- **Exercise animations**: `src/components/ExerciseAnimation.tsx` loops the reviewed start/end illustrations where available (tap to pause, respects reduced-motion). Shown in the exercise detail sheet and as a small thumbnail in the workout player.
- **Instructions**: step-by-step "How to do it" list in the detail sheet (first 3 steps, "Show all steps" for the rest).
- **Downloaded media, not hot-linked**: images live in `public/media/exercises/` and are described by `src/data/exercise-media.json`.

### Reviewing exercise media
```bash
npm run media -- --check       # offline check of exercise IDs, guides, approved paths and files
npm run media -- --find curl   # list candidates only
npm run media                  # fetch missing approved images and update frame lists
npm run media -- --force       # refresh approved images from the pinned revision
```

Compare both poses, the equipment and the direction of movement with the form cues and written steps. Add verified filenames in playback order to `scripts/media-map.json`. Omit uncertain matches for the written guide. Edit instructions in `src/data/exercise-media.json`. When changing a narrated guide, replace or unlist its old how-to clip and remove the stale file before rebuilding.

### Credit
The `atrova-*` drawings and renders were made for ATROVA with AI image tools. The numbered PNGs are unmodified illustrations by Greg Priday from [Everkinetic](https://github.com/everkinetic/data/tree/446bb9a3d0c3beb6b84f7c9d77dfc8af707a2ab6/dist/png) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Filenames match the originals. Some written instructions come from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (Unlicense). Its photo rights are unconfirmed.

## Stage A: XP, levels, achievements
- **XP rules** (`src/utils/xp.ts`, `src/utils/level.ts`): 50 XP per real workout (3+ exercises, each with a done non-warm-up set), 30 XP per new personal record (max 3 per workout, first time doing an exercise is not a record), 100 XP when a Mon to Sun week reaches 4 real workouts. No XP per set, none for weight size, no penalty for rest or sick days.
- **Idempotent**: every XP event has an id built from what earned it (`workout:<session>`, `pr:<session>:<exercise>`, `week:<monday>`), so finishing or restoring twice never pays twice.
- **Levels**: total XP for level n = `100 * (n-1)^1.5`.
- **Achievements**: `src/data/achievements.json` (15 starters), evaluated in `src/utils/achievements.ts`.
- **Storage**: IndexedDB version 2 adds `xpEvents` and `achievements`. Backup file is now version 2; version 1 backups still import, and XP is rebuilt from their sessions on next launch (`backfillProgression`).
- **UI**: level card on Home and Profile, XP/level-up/achievement card on the finish screen, achievements grid in Profile.

## Deploying
GitHub Pages serves the app under `/lvlup/`; the workflow sets `GITHUB_PAGES=true` and `vite.config.ts` turns that into `base: '/lvlup/'`. Cloudflare and local dev use `/`. Media and audio paths go through `src/utils/assetUrl.ts` so they follow the base.

## Stage B: camera and clips
- **Record** button on every set screen opens an in-app camera (`src/components/creator/CameraSheet.tsx`): video (max 60 s) or photo, front/rear switch, retake, or pick a photo/video from the gallery. Nothing is saved until you tap Save.
- The camera is requested only when that sheet opens, and every camera track is stopped when it closes.
- Clips are stored in IndexedDB (v3: `media` holds details, `mediaBlobs` holds the files) and linked to the workout, exercise and set. They are NOT in the JSON backup (too big); the Profile card shows count and size and can delete them all. Deleting a workout deletes its clips.
- Video format is picked per browser (`pickRecorderMime`): mp4 where available (iPhone), otherwise webm.
- Camera needs HTTPS (Cloudflare and GitHub Pages both are).

## Look and feel
- **Themes**: Profile > Appearance switches dark/light and the accent (lime, green, blue). CSS variables live in `src/index.css` (`data-theme` / `data-accent` on `<html>`), the choice is kept in localStorage and applied by a small script in `index.html` before first paint. Components use the color tokens (`bg-surface`, `text-ink`, `text-accent`...), never hex values.
- **Streak flame** (`src/components/Flame.tsx`): grey when there is no streak, blue for days 1-2, orange for 3-13, red from 14. Animated, and still for people who set "reduce motion".
- **Record your workout**: one button in the workout header (always visible); the clip viewer is the "N clips" row on each exercise.

## Navigation and routines

- Three tabs, like most modern trackers: **Home**, **Workout**, **Profile**.
- **Workout** holds three segments: Program (your plan), Explore (ready made routines from `src/data/routines.json`) and Exercises (library with pictures).
- Starting a routine creates a normal session with its own `title`; XP, PRs and history work the same as for the program.
- **Profile** has Overview (level, achievements, stats, recent workouts) and Settings (theme, gym, backup).
- Sheets are rendered through `src/components/ui/Portal.tsx` so they always cover the screen, even inside an animated page.
- There is no in-app social feed. Sharing goes to other apps through the system share sheet (Stage C).

## Goals, plans and your own workouts

- Goals: Shape and tone, Fat loss, Build muscle, Get stronger, General fitness.
- **Build my plan** (Workout > Explore) creates a weekly plan from goal, days a week (2 to 5) and the equipment your gym has. Code: `src/utils/planGenerator.ts`. It never picks an exercise your gym lacks, and avoids repeating exercises across the week.
- **Build your own workout** lets you pick exercises, sets and reps, then save it (stored in settings, so it is in the JSON backup) or start it at once.
- **My gym** has one tap setups (Full gym, Home gym, No equipment) plus per exercise switches. Equipment types: machine, cable, barbell, dumbbell, kettlebell, band, bodyweight.
- The library has 145 exercises, including glute, inner thigh, home and cardio work. Cardio counts in seconds and is not a muscle group for the "all muscles" achievement.

## Onboarding, your program and calories

- First launch asks: name, Woman/Man/Other, age, height, weight, goal, experience, days a week and where you train. It then builds your weekly program (`generatePlan` then `programFromRoutine`, stored in `settings.program`). People who started earlier keep the built-in program until they choose "Use as my program".
- The same goal gives a different week by sex: women who want muscle get the glute and leg led split, men who want shape get the upper body led split (shown as "Athletic look").
- `src/utils/planHelpers.ts` exposes the active plan (`PLAN`, `sessionLabel`) and `setActivePlan`, which `App.tsx` calls from `settings.program`. Every fourth week is a deload week.
- Workout > Program shows the plan and lets you edit any day (add, remove, change sets and reps).
- Home: hero with today's workout, shortcuts (Program, Routines, Calories, Exercises, Progress, My gym), week strip, level and streak.
- Calories (`#/nutrition`): daily calorie and protein target from age, height, weight, sex, goal and training days (Mifflin St Jeor, with a safe floor), plus a manual food log in `settings.mealLog` (kept about 4 months, included in the backup). There is no food database on purpose: nutrition databases need a paid licence. The target is an estimate, not medical advice.

## Atrova brand

- Name: ATROVA (was LVLUP). Storage names (IndexedDB `lvlup-personal-db`, `lvlup-theme`, backups) keep the old spelling on purpose so nobody loses data.
- Mark: an A with a V cut into it. Source `public/icon.svg`; PNG icons (`icon-192`, `icon-512`, `apple-touch-icon`, `icon-maskable-512`) were rendered from it. In the app it is `AtrovaMark` in `src/components/ui/Icons.tsx`; the intro uses `BrandHero`.
- Dark theme is near black (`#0A0A0B`) with white text and a lime, green or blue accent; light theme is unchanged.
- Home hero shows a photo (`public/images/hero-row.webp`) for people who chose Man; everyone else sees the mark artwork until imagery for them exists. `public/images/hero-torso.webp` is saved for later use.
- The logo and photos are AI generated. Before a public launch, get the logo checked for lookalikes and trademark rights.


## Appearance (Profile, Settings)
- Dark or light, five colors (Lime, Green, Blue, Red, Black and White).
- Wallpaper: none, six built-in gradients, or the person's own photo. The photo is shrunk and stored in its own IndexedDB (`atrova-wallpaper`), so it stays out of the JSON backup.
- The streak pill on Home opens a half-height sheet with the layered flame (blue, orange or red by streak length), a counting number and this week.

## Where to change things

| What | Where |
| --- | --- |
| Words on most screens (Plan, Home, player, achievements) | `src/i18n/en.json` |
| Words on the Calories screen | `src/screens/Nutrition.tsx` and `src/components/FoodSheet.tsx` |
| Foods, calories, protein, fat, emoji, which units each food gets | `src/data/foods.ts` (`kind`: piece, dish, dry, glass, cup) and `src/utils/foodUnits.ts` |
| How the 24 weeks change from block to block | `src/utils/program.ts` (`EXTRA_SETS`, `BLOCK_FOCUS`) |
| Colours, glow, animations | `src/index.css` |
| Space between things | the `space-y-*`, `gap-*`, `p-*` classes in each screen (`space-y-4` is the page rhythm) |
| Height of the scrolling lists on Calories | `MEALS_HEIGHT` and `FOODS_HEIGHT` at the top of `src/screens/Nutrition.tsx` |

Meal reminders: times and names are in `settings.mealReminders` (defaults in `src/utils/mealReminders.ts`). They are turned into a daily repeating calendar file, because a web app cannot ring once it is closed.

## Design tokens

All in `src/index.css`.
- Fonts: Barlow Condensed (titles and every number, `font-mono` = number font) and Inter (text). Loaded from Google Fonts in `index.html`. To self-host later: `npm i @fontsource/barlow-condensed @fontsource-variable/inter`, import them in `src/main.tsx`, and remove the link tags.
- Type classes: `num-xl`, `num-lg`, `title`, `heading`, `section-label`, `caption`.
- Radius: `rounded-lg` 8, `rounded-xl` and `rounded-2xl` 12, `rounded-3xl` 16 (cards), sheets 20.
- Buttons: `src/components/ui/Button.tsx` (primary lime, secondary outlined, ghost text, danger text and border).
- Lime is for primary actions, active states and progress only.

## Look
Three styles, picked in Profile > Appearance > Style (default is Matte). All of them live in `src/index.css`, in the "Surfaces" block:
- **Matte**: frosted glass cards over a soft colour backdrop (`#wallpaper`, tinted by the accent).
- **Liquid**: brighter glass, glass buttons and a floating tab bar. Uses one light blur to stay smooth on budget phones.
- **Solid**: flat cards, no blur, the original colours.

Cards use the `.soft-glass` class and secondary buttons `.btn-glass`, so a screen looks right in every style without extra code.
Protein / carbs / fat colours follow the accent (`--macro-*` in `src/index.css`).

Tabs: Home, Explore (workout program, routines, exercises by muscle), Analytics (streak, charts, weight log), Profile.
Discover and Music (top of Home) are "coming soon" pages: `src/screens/ComingSoon.tsx`.
