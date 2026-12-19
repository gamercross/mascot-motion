# mascot-motion

![A seal drawn in code heads a ball, splits into thirty-two seals and is pulled back into the ball](docs/mulgae.gif)

**One character in, one short motion graphic out: drawn in code, cut on the beat, checked before you publish.**

An agent skill and a tiny renderer. You bring a character (or let the agent draw one in code); the skill walks through seven steps from reading a reference to an upload folder. Needs Node 22+, Chrome and ffmpeg. No packages to install.

Made with reference to a video by the designer DeokDi (디자이너 덕디): [캐릭터 이미지 하나로 시작하는 버추얼 모션그래픽](https://youtu.be/GITArBzlmGY). Details are in [Reference and credit](#reference-and-credit).

[한국어 설명은 아래에 있어요.](#한국어)

## Install the skill

```sh
git clone https://github.com/gamercross/mascot-motion && mkdir -p ~/.claude/skills && cp -r mascot-motion/skills/mascot-motion ~/.claude/skills/
```

Keep the cloned `mascot-motion` folder and open your agent inside it: the skill runs the tools in its `engine/`.

Then ask your agent for a motion graphic of your character. The skill text is `skills/mascot-motion/SKILL.md`.

## Three commands

Run them from the repository folder.

```sh
node engine/render.mjs example/mulgae/film.html --out out/mulgae.mp4   # draws all 1440 frames, adds the music at -14 LUFS
node engine/check.mjs example/mulgae                                   # five checks, exit code 1 if one fails
node engine/sheet.mjs out/mulgae.mp4 out/sheet.jpg --every .5          # contact sheet to look at
```

The same commands work for `example/mulgae-shorts` (the upright cut, 1080 x 1920), `example/journey` (the 68-second making-of film) and any copy of `skills/mascot-motion/template` (a 10-second starter with its own character). `node --test test/*.test.mjs` runs the tests. Open any `film.html` in a browser for a live preview once it has been rendered.

## The seven steps

1. **Read the reference.** One frame every half second; write down its grammar, not its pictures.
2. **Cast the character.** One mark, three colours, five moods, five poses, as a function of its values.
3. **Show the feel.** Four still frames to a person before anything moves.
4. **Beat and story.** Every scene gets a first beat, a last beat and a visible cause.
5. **Move.** `seek(t)` draws each frame from the time alone.
6. **Look and fix.** Contact sheets, the three weakest cuts, at most three rounds.
7. **Deliver.** Upright cut, thumbnail, subtitles, description; a person uploads.

## What is in here

| Path | What it is |
|---|---|
| `engine/render.mjs` | Headless Chrome draws every frame, ffmpeg encodes, the score is mixed in at -14 LUFS |
| `engine/music.mjs` | A small seeded synthesiser: drums, bass, marimba, pads, effects, side-chain, reverb |
| `engine/check.mjs` | Cuts on the beat, no heavy flashing, repeatable frames, text in the safe area and not overlapping, length and loudness |
| `engine/sheet.mjs` | Contact sheets, also at phone width with the covered parts shaded |
| `engine/compare.mjs` | Tells whether two renders are the same film |
| `example/mulgae/` | The seal film: a seal loses its ball, follows it to the bottom of the sea and brings it home |
| `example/mulgae-shorts/` | The same film laid out again for phones |
| `example/journey/` | How the seal became the film, drawn with the same engine. The two pictures in `assets/` are frames of the seal film before and after a fix; the numbers on screen are commits of the private working repository |
| `skills/mascot-motion/` | The skill: `SKILL.md`, Korean notes, references and the starter template |

## What it cannot do

- Speech, lip sync or voice-over.
- Live footage or photo-real pictures.
- Long films. It is built for 10 to 30 seconds; the making-of film at 68 seconds is about the limit.
- Listen. The music is measured (loudness, peaks), not heard; a person has to listen before publishing.

## Reference and credit

This project was made with reference to 「[캐릭터 이미지 하나로 시작하는 버추얼 모션그래픽](https://youtu.be/GITArBzlmGY)」 by the designer DeokDi ([디자이너 덕디 on YouTube](https://www.youtube.com/@DeokDi)). Only the principles were studied: one motif everywhere, one character reused in many crops, cuts on the beat, a small palette, a quiet ending. No characters, marks, colours or scenes were taken, and none are in this repository.

## Made with AI

The code, the films and the text were made together with an AI coding agent and checked by a person.

## Licence

Code, the seal and the starter character: MIT, see `LICENSE`. The Jua typeface: SIL Open Font License 1.1, see `example/mulgae/assets/fonts/OFL-Jua.txt`.

---

## 한국어

캐릭터 하나를 코드로 그린 짧은 모션그래픽으로 만드는 에이전트 스킬과 작은 렌더러예요. 박자 위에 컷을 놓고, 내보내기 전에 검사 다섯 가지로 확인해요. Node 22 이상, 크롬, ffmpeg만 있으면 되고 따로 깔 패키지는 없어요.

- 스킬 설치: 위의 한 줄을 그대로 쓰면 돼요. 받은 `mascot-motion` 폴더는 지우지 말고 그 안에서 에이전트를 여세요. 스킬이 그 안의 `engine/`을 써요. 한국어 설명은 `skills/mascot-motion/SKILL.ko.md`에 있어요.
- 명령 셋: 위의 `render` · `check` · `sheet`. 저장소 폴더에서 돌려요.
- 일곱 걸음: 본보기 읽기 → 주인공 정하기 → 느낌 먼저 보이기 → 박자와 이야기 → 움직이기 → 보고 고치기 → 내보내기.
- 못 하는 것: 말과 입 모양, 실사, 긴 영상. 소리는 크기만 재고 귀로 듣지는 못해요.
- 출처: [디자이너 덕디](https://www.youtube.com/@DeokDi) 님의 영상 「[캐릭터 이미지 하나로 시작하는 버추얼 모션그래픽](https://youtu.be/GITArBzlmGY)」을 참고해서 만들었어요. 원리만 배웠고 캐릭터 · 표시 · 색 · 장면은 가져오지 않았어요.
- AI와 함께 만들었어요. 코드 · 영상 · 글을 AI 코딩 에이전트와 함께 만들고 사람이 확인했어요.
- 라이선스: 코드와 물개, 시작 꾸러미 캐릭터는 MIT. Jua 글꼴은 SIL OFL 1.1.
