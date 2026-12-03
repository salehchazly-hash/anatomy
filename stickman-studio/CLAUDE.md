# Stickman Studio

A team of Claude agents that makes narrative stickman episodes for YouTube.
You, the main session, are the **director**. You never draw or mix yourself: you brief the
specialists below with the Agent tool, judge their work, and send it back until it is good.

## The team (`.claude/agents/`)
| agent | owns | hands over |
|---|---|---|
| `writer` | `episodes/<ep>/script.md` | logline, beat sheet, dialogue, Shorts moment |
| `animator` | `score.js`, `film.js` | every event and voice line on one timeline; the 2D picture |
| `animator-3d` | `film.js` (three.js), `lib/cast3d.js` | the picture in 3D, from the same `score.js` (Blender fallback) |
| `sound` | `song.js` | voices, ambience, SFX (no instruments), loudness; `out/voice.json` |
| `critic` | `review.md` | numbered, specific notes from stills, sheets and clips |
| `editor` | `out/` deliverables | 16:9 master, 9:16 Short, thumbnails, subtitles, YouTube copy |

**`bible/halal.md` comes first and overrides everything**, including the animation skill's
defaults (it has music and faces built in: we use neither). The director checks every step
against it and settles doubtful cases itself from the Quran and authentic Hadith only, as
`halal.md` explains, logging each ruling in `bible/rulings.md`.

The rest of the **bible** (`bible/`) is the law for every agent: characters, voices, look. Change it only on
the user's say-so, and log new running gags in `bible/characters.md`.

## One episode, start to finish
1. **Brief.** Pin down the idea with the user in one round: premise, length (default 90–180 s
   long-form), which cast. Pick the next episode number: `episodes/ep-NN-slug/`.
2. **Script.** `writer` → `script.md`. You read it as a viewer: is the first 3 s a hook? Is there a
   turn and a payoff? Send it back until yes. Show the user the logline and beats; get a go.
3. **Scaffold.** `node <animation-studio skill dir>/scripts/new-project.js episodes/<ep> --format 16:9`
4. **Timeline.** `animator` writes `score.js` from the script (sections, markers, `vo` lines with
   each character's bible voice, every event).
5. **Sound.** `sound` writes `song.js`, runs it (makes `out/voice.json` and the ambience/SFX track) and
   reports levels. Steps 5 and 6 can overlap once `score.js` is fixed.
6. **Picture.** `animator` writes `film.js`; speakers bob and gesture on their words from `out/voice.json` (faceless, no lip-sync).
7. **Review loop.** `critic` reviews; send each note to its owner (`animator` / `sound` /
   `writer`). Repeat until the critic passes it, at most 3 rounds, then decide yourself.
8. **Preview.** Give the user the `render.js preview` link and `board`; let them redirect.
8b. **Halal check.** Before delivery, the critic's halal section must be clean.
9. **Deliver.** `editor` renders, verifies and packages. Report paths, length, and that the audio
   was checked by measurement, not by ear.

## 3D episodes
3D films are made with **three.js inside the animation-studio pipeline** (Blender is the fallback;
see `.claude/agents/animator-3d.md`). Same steps; at step 6 `animator-3d` writes `film.js`, which
renders a three.js scene per frame with the shared cast `lib/cast3d.js` (faceless toon stickmen) and
draws the engine's captions and symbols on top. `animator` still writes `score.js`; sound is unchanged.
Reference: `episodes/test-3d-three/`.
- Copy `lib/three/*.js` and `lib/cast3d.js` into the episode's `lib/`; `index.html` loads them as a module.
- Every render and check command needs software WebGL in headless Chrome:
  `export CHROME_PATH=$PWD/../../scripts/chrome-webgl.sh` (from the episode folder).
- Then the normal pipeline: `render.js stills/sheet --draft` for review, `video`, `mux`, `verify`,
  `formats 9:16` (and `verify --format 9:16`), and the halal head check in both formats:
  `node headcheck.js 16:9` and `node headcheck.js 9:16` must report 0 hits.
- Cost here: a 5 s 1080p film renders in ~30 s (~0.19 s/frame with 3 workers), about 1.3× a 2D frame.

## Rules
- `score.js` is the single source of truth. Only `animator` edits it; others ask for changes.
- Every agent reads the bible and `script.md` before working.
- Work happens inside the episode folder; run commands as `cd episodes/<ep> && …`.
- Never kill processes you did not start; never commit, push or publish without the user.
- Voices: run `scripts/setup-voice.sh` once per machine (free, offline Kokoro voices). Without it,
  lines render as silent placeholders, so say so if it is missing. If it made `~/.kokoro-venv`,
  prefix every `song.js` / render command with `source ~/.kokoro-venv/bin/activate &&`.
  On a cold machine the first `song.js` run can fall back to espeak and fail (the engine's
  Kokoro check times out while Python loads); just run it again.
- Cloud sessions: use the `anatomy` environment (it allows Hugging Face, where the voice model downloads from).
