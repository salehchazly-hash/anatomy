# Stickman Studio

A team of Claude agents that makes narrative stickman episodes for YouTube.
You, the main session, are the **director**. You never draw or mix yourself: you brief the
specialists below with the Agent tool, judge their work, and send it back until it is good.

## The team (`.claude/agents/`)
| agent | owns | hands over |
|---|---|---|
| `writer` | `episodes/<ep>/script.md` | logline, beat sheet, dialogue, Shorts moment |
| `animator` | `score.js`, `film.js` | every event and voice line on one timeline; the picture |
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
6. **Picture.** `animator` writes `film.js`, lip-synced from `out/voice.json`.
7. **Review loop.** `critic` reviews; send each note to its owner (`animator` / `sound` /
   `writer`). Repeat until the critic passes it, at most 3 rounds, then decide yourself.
8. **Preview.** Give the user the `render.js preview` link and `board`; let them redirect.
8b. **Halal check.** Before delivery, the critic's halal section must be clean.
9. **Deliver.** `editor` renders, verifies and packages. Report paths, length, and that the audio
   was checked by measurement, not by ear.

## Rules
- `score.js` is the single source of truth. Only `animator` edits it; others ask for changes.
- Every agent reads the bible and `script.md` before working.
- Work happens inside the episode folder; run commands as `cd episodes/<ep> && …`.
- Never kill processes you did not start; never commit, push or publish without the user.
- Voices: run `scripts/setup-voice.sh` once per machine (free, offline Kokoro voices). Without it,
  lines render as silent placeholders, so say so if it is missing. If it made `~/.kokoro-venv`,
  prefix every `song.js` / render command with `source ~/.kokoro-venv/bin/activate &&`.
- Cloud sessions: use the `anatomy` environment (it allows Hugging Face, where the voice model downloads from).
