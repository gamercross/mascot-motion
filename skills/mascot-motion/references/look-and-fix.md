# Look and fix

## Look

```sh
node engine/sheet.mjs out/film.mp4 out/sheet.jpg --every .5                 # the whole film
node engine/sheet.mjs out/film.mp4 out/cut.jpg --from 9.2 --to 9.8 --every .1  # one transition
node engine/sheet.mjs film/film.html out/at.jpg --at 3.75,6.4,13.1           # chosen moments, straight from the page
```

Look for, in this order: an empty or dead frame, a cut whose cause you cannot see, two things fighting for attention, text that is hard to read, a jump that is not on the beat. Write each weak cut down with its time, fix the three weakest, render, look again. Stop after three rounds and say what is still weak.

## The five checks (`node engine/check.mjs <dir>`)

| Check | Passes when | When it fails |
|---|---|---|
| cuts | Every scene change and step is within one frame of a beat; contacts on the half beat; whole-picture jumps in the mp4 fall on beats | Move the scene start to a whole beat in `beats.json`, or move the motion so the jump lands on the beat |
| flash | No more than three flashes in any second over a quarter of the picture | Slow the change down, make it smaller, or do not swap a dark and a bright full frame back and forth |
| repeat | The same time drawn twice in two browsers gives the same pixels, and the mp4 matches the page | Remove clocks and unseeded randomness from `seek`; render again if the page changed since the mp4 |
| text | No two pieces of readable text overlap; all of it inside the middle 80%; with `covered` also out of the covered parts and no face resting there | Move the words; text that only decorates can carry `data-decor` |
| file | Length, size, frame rate, pixel format, -14 LUFS, true peak under -1 dBTP | Render again; check `duration` and `size` in `beats.json` |

A test in `test/` moves one cut by 0.1 s and expects the cuts check to fail. Keep a test like it for your own film: a check that never fails proves nothing.

## Keep a finished film finished

After changing the engine or code a finished film shares, render it again and compare:

```sh
node engine/compare.mjs out/film.mp4 old/film.mp4   # mean difference per half second, limit 1 of 255
```
