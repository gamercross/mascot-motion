# Film: beat map, scenes, acting, score

## Beat map (`beats.json`)

One file that the film, the music and the checks all read.

```json
{ "bpm": 128, "fps": 60, "duration": 24, "size": [1920, 1080],
  "scenes": [ { "id": "bounce", "from": 0, "to": 4, "steps": 1, "cause": "every touch paints the world a new colour" } ] }
```

- `from` and `to` are beats. At 128 BPM a beat is 0.46875 s. Scene starts must be whole beats.
- `steps` means the picture changes every that many beats inside the scene (each step is a cut the check measures).
- `cause` is required. Write the thing on screen that makes the change: a ball lands, a door shuts.
- An upright or other variant can start from another map: `{ "extends": "../film/beats.json", "size": [1080, 1920] }`. It shares scenes and score.

The renderer writes `beats.js` (the same data plus the score as `window.BEATS` and `window.SCORE`), because a page opened from disk cannot read JSON.

## Scenes as functions of time

`film.html` loads `beats.js`, the character and `scenes.js`, which must define:

- `window.seek(t)`: draw the whole frame for time `t` into the SVG. Nothing may depend on earlier calls.
- `window.ready`: a promise that resolves when fonts and pictures are loaded.
- `window.cutKey(t)`: the scene id (and step) at `t`, so the check can find every cut.
- `window.touches` (optional): beats on which something lands, checked against the half-beat grid.

Work in beats inside `seek`: `const b = t / (60 / BEATS.bpm)`. Small helpers do most of the work: `pr(b, from, to, ease)` for progress, `spring` and `ring` for overshoot, a seeded `rn(i)` for variety.

## Acting

- A change of mood is a take: anticipation (a small stretch), squash with the eyes shut, the new face, settle.
- The head leads, flippers or arms follow a few hundredths of a beat later. Never move two of anything in unison.
- One star per frame. If two things want attention, one of them waits a beat.
- Contacts (a ball landing, a foot on the floor) sit on the beat or exactly half-way.
- A held shot still breathes: blink, slow drift, a small bob.
- Keep the character a pure function of its values (`seal({ eye, mouth, pose, look, ... })`). Then acting is changing numbers over time.

## Score (`score.json`)

- `chords`: `[beat, [bass, notes...]]`, the first one at beat 0.
- `patterns`: positions inside a four-beat bar, per instrument: `kick`, `clap`, `hat`, `shaker`, `bass`, `stab`, `arp`.
- `layers`: per scene id, which of those play and how loud, plus `pad`, which holds the chords and needs no pattern. A scene id that is missing here gets no backing and no warning, so rename ids in both files.
- `extra`: `[instrument, beat, gain]` for single hits.
- `lead`: `[beat, midi note, gain]` for the melody.
- `effects`: `[scene id, beat offset, kind, gain, why]`, one sound for each visible cause. Kinds: `pop`, `impact`, `whoosh`, `riser`, `drop`. A `riser` also needs its length in beats as a sixth value (`["gather", 2, "riser", 0.6, "holds breath", 2]`); without it, it is silent.
- Build by taking away: the busiest scene has everything, quiet scenes keep a pad. A drop of the drums before the big moment makes it land.
- The synthesiser is seeded, so the same score gives the same file. Loudness is set at render to -14 LUFS with peaks under -1 dBTP.
- You cannot hear it. Report the measured loudness and ask a person to listen.
