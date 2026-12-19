---
name: mascot-motion
description: Turn one character into a short motion graphic (about 10 to 30 seconds) drawn entirely in code, with music on the beat, plus an upright cut for phones and a making-of film. Use when someone wants a mascot or logo character animated into a short video, a YouTube Short, a channel intro, or wants to learn the craft from a reference video without copying it. Needs Node 22+, Chrome and ffmpeg; nothing to install.
---

# mascot-motion

One character in, one short film out. Every frame is drawn by `seek(t)` from the time alone, the music is synthesised from a score on the same beat map, and five checks say whether the result is on the beat, safe for the eyes, repeatable, readable and the right size and loudness.

Korean notes: `SKILL.ko.md`. Details: `references/`.

## When to use

- A character (yours, or one drawn in code) should become a 10 to 30 second motion graphic.
- You have a reference video whose feel you like and want to learn its grammar, not copy it.
- You need the same film upright for Shorts or Reels, or a making-of film of how it was made.

Not for: speech or lip sync, live footage, films longer than about a minute, photo-real looks.

## What you need

- Node 22 or newer, Google Chrome (or Chromium, or `CHROME=/path`), ffmpeg 6 or newer.
- This repository. `engine/` holds the four tools; `skills/mascot-motion/template/` is a 10-second starter.
- One character, as an SVG drawing or as a description. A typeface with an open licence if the film has words.

## Rules that are not negotiable

1. **Learn principles from a reference, never its scenes.** Write your own story: its own order of scenes and its own compositions. Then put a contact sheet of the reference and one of your film side by side, time by time, and look for the same layout at the same moment. (This project fell into exactly this on its first cut and had to rewrite the story.) No reference video? Skip step 1 and every side-by-side, and say so in your report.
2. **Show the feel first.** Before anything moves, draw four still key frames and show them to a person. Wait for their answer. If nobody can answer, stop there and hand over the four pictures. Go on only if the person who asked told you in advance to finish without them, and then say at the top of your report that the pictures were not approved.
3. **Say what you could not check.** An AI cannot hear. Say plainly that the sound was only measured (loudness, peaks, waveform) and ask a person to listen. The same for motion seen only as still frames.
4. **People publish.** Uploading, making a repository public and turning on platform labels are done by a person.

## The seven steps

Each step ends with something you can look at, and a way to check it.

| Step | Do | Out | Check |
|---|---|---|---|
| 1. Read the reference | One frame every 0.5 s: `node engine/sheet.mjs ref.mp4 ref-sheet.jpg --every .5`. Write down its grammar: one motif, how the character is reused, cut rhythm, palette size, how it ends. | A table of principles | Nothing in the table names its characters, marks or colours |
| 2. Cast the character | One mark, three colours plus a neutral on the character (the outline ink and background tints do not count), five moods (say calm, curious, strain, glad, tired), five poses (say rest, stretch, squash, shrink, hop). Write it as a pure function of its values (see `template/character.js`, which has only two moods). | `character.js`, one still of each mood and pose | Same values give the same picture; mood and pose change only through values |
| 3. Show the feel | Four still key frames of different moments. | Four pictures | **A person says yes** before step 4 |
| 4. Beat and story | Pick a tempo (128 BPM is a good start). In `beats.json` give every scene its first and last beat and a **cause**: the thing on screen that makes the change. Scenes leave no gap, and the last `to` is `duration * bpm / 60` (10 s at 128 BPM is 21.3333). Write `score.json` on the same beats (format in `references/film.md`). | `beats.json`, `score.json` | Every scene has a cause; the story differs from the reference (rule 1) |
| 5. Move | Write `scenes.js`: `seek(t)` draws everything from `t`. No clocks, no unseeded randomness. Act with anticipation, squash and settle. | `film.html`, a first render | `node engine/check.mjs <dir>` passes |
| 6. Look and fix | Contact sheet every 0.5 s, transitions every 0.1 s. Fix the three weakest cuts, render, look again. At most three rounds. | A finished film | Five checks pass; you can name what changed in each round |
| 7. Deliver | Upright cut, making-of if wanted, thumbnail, subtitles, description. | An upload folder | `references/deliver.md` checklist |

Commands:

```sh
node engine/render.mjs my-film/film.html --out out/my-film.mp4   # draws every frame, adds the score at -14 LUFS
node engine/check.mjs my-film                                    # five checks, exit code 1 if one fails
node engine/sheet.mjs out/my-film.mp4 out/sheet.jpg --every .5   # contact sheet to look at
```

Start a new film by copying `skills/mascot-motion/template/` to a folder of its own and running the first two commands. It renders and passes as it is. The video must be named after the folder (`my-film/` gives `out/my-film.mp4`), or pass `--mp4` to `check.mjs`.

**Stills need files.** `sheet.mjs film.html` reads `beats.js`, which only `render.mjs` and `check.mjs` write. In a fresh copy it stops with `BEATS is not defined`, and after an edit to `beats.json` or `score.json` it shows the old data until you render again. So for step 3, draw the character and a rough `seek` with draft beats, render once (`--draft` is enough), then take the four pictures:

```sh
node engine/render.mjs my-film/film.html --out out/my-film.mp4 --draft
node engine/sheet.mjs my-film/film.html out/stills.jpg --at 1,3.3,5.2,8.5
```

## Done means

- `check.mjs` passes all five: cuts on the beat (within one frame), at most three flashes in any second, the same frame drawn twice is the same, words inside the safe area and not on top of each other, length, size, frame rate and -14 LUFS.
- A contact sheet was looked at after the last change, and the weakest cuts were fixed, with before and after written down.
- Side-by-side with the reference, if there was one, shows no shared composition at the same moment.
- Your report lists what was not checked: sound by ear, motion at full speed, small screens.
- `package.json` still has no dependencies.

## Common mistakes

- **Copying the order of the reference.** A borrowed scene list makes a copy even with new drawings. Write the story first, in one sentence, before any scene.
- **Cuts with no cause.** If you cannot say what on screen makes the change, the cut feels random. Put the cause in `beats.json`.
- **Time from the clock.** `Date.now()`, `performance.now()` or `Math.random()` inside `seek` makes frames that cannot be drawn again. Seed everything.
- **Everyone moves together.** Two arms, two eyes or a crowd moving in unison looks mechanical. Offset them by a few hundredths of a beat.
- **A still frame.** Even a held shot needs slow motion somewhere: breathing, a blink, drifting dots.
- **Text near the edge.** Keep words in the middle 80%; for upright cuts also out of the parts the app covers (`references/upright.md`).
- **Changing a finished film by accident.** After touching the engine or shared code, render again and run `node engine/compare.mjs new.mp4 old.mp4`.

## References

- `references/film.md`: beat maps, scenes as functions of time, acting, the score.
- `references/look-and-fix.md`: sheets, the five checks and what to do when one fails, weak cuts.
- `references/upright.md`: the 9:16 cut, covered parts, phone-size viewing.
- `references/deliver.md`: making-of film, thumbnail, subtitles, description, the upload checklist.
