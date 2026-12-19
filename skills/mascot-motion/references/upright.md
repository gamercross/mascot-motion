# Upright cut (9:16)

Lay the film out again for a phone held upright. Same story, same beats, same music; not a crop.

1. Make a folder with a `beats.json` that extends the wide one and sets the size and the covered parts:

   ```json
   { "extends": "../film/beats.json", "size": [1080, 1920],
     "covered": { "top": 0.15, "right": 0.12, "bottom": 0.2, "left": 0.05 } }
   ```

   and a `film.html` with `viewBox="0 0 1080 1920"` that loads the same character and scenes.
2. In the scenes, read `BEATS.size` and pick upright positions where the wide ones do not fit: paths of moving things, where words sit, grids (a 8 x 4 board becomes 4 x 8, and every step of it should stay balanced).
3. Mark the face of the character with `data-face` on its group. The text check then fails if a face rests in a covered part for more than 0.3 s; passing through is fine.
4. Look at it at phone size, with the covered parts shaded:

   ```sh
   node engine/sheet.mjs out/film-upright.mp4 out/phone.jpg --every .5 --thumb 390 --covered .15,.12,.2
   ```

   If the character or the ball is hard to see at 390 px wide, make it bigger or brighter in the upright layout only.
5. The wide film must not change. Render it again and run `engine/compare.mjs` against the old file.
