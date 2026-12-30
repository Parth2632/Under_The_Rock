# Picture stories, step 1: the player

**Goal:** the lake, cricket and satellite stories run from story files in the real project, on this computer only.

**Design:** `docs/superpowers/specs/2026-12-30-picture-stories.md`

**Kept apart until the switch:** a second page, `stories.html`. The live game's `index.html` isn't touched, and a build doesn't include the new page.

| Part | File | Done when |
|---|---|---|
| Story format and its checker | `src/story/types.ts`, `check.ts` | A test proves that a wrong name, a missing person, a bad shape, a link that isn't https and too long a line are all refused |
| Shapes to drawing | `src/story/shapes.ts` | A drawing is scaled to its height and stays sharp |
| Moves | `src/story/act.ts` | Tests play every story file from start to end without a screen |
| Drawings and places | `people.ts`, `kit.ts`, `things.ts`, `places.ts`, `world.ts`, `pics.ts` | Lake and cricket look as they did in the test game |
| Runner | `stage.ts` | A reload in the middle brings the same picture back |
| Screens | `src/ui/StoryPlay.tsx`, `StoryDay.tsx`, `src/StoryApp.tsx` | Three stories, the day's end, streak, paused day, all without scrolling |

**Clever mechanic: save the cause.** Only the choices are saved. A reload plays the earlier scenes again with no waiting, so the picture can't differ from what the player saw.

**Checks:** unit tests, both old test suites, five screen sizes, a slow phone, a reload in the middle, and all sounds without errors.
