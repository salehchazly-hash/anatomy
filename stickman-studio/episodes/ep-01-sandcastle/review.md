# Review — ep-01 "Stick Builds a Sandcastle" (round 1)

Checked: `render.js qa`, `render.js pacing --draft` (on a fresh `out/video-draft.mp4`), `out/sheet.png`,
`out/sheet-9x16.png`, draft stills at every cut and hit, full-res head close-ups, frames pulled from the
draft video at 53.5–57.5 s, 87–91 s and 104.6–108.6 s, 9:16 stills at 53–59.5 s, `levels.js`,
and a per-line voice-to-bed measure from the stems.

Measured: -14.2 LUFS, peaks -1 dBFS. Pacing: first movement 0.03 s, first sound 0.00 s, 7 hits in the first 3 s,
first text 1.5 s, **longest stretch without a cut 29.0 s from 76.0 s**. QA: three end-card contrast warnings.
Every voice line sits 15–22 dB above the bed, except "Oh." at +8 dB, which still reads.

## Notes (most important first)

1. **[owner: animator] 10.0, 33.6, 66.5 s, and the Short's first frame — shells beside heads look like eyes.**
   The shell line is white ovals. In these shots one sits exactly at head height, touching Stick's black head
   (10.0 s, both 16:9 and 9:16; 33.6 s) or Dot's hood (66.5 s). On a phone a white oval on the edge of a black disc
   looks like an eye. The heads themselves are clean, but per halal.md we take the cautious side.
   — Fix: skip drawing any shell within about 1.5 head radii of a head, or move the shell line so it never passes
   behind a head in these shots. Draw shells as small pinkish-grey commas, not white ovals.
2. **[owner: animator] 76–105 s — one locked wide shot for 29 s, with the payoff too small to see.** The characters are
   about 20 % of frame height, packed into the left third. About 40 % of the frame is empty sky, and the right half is
   empty sand plus the old ruin. The moat fill, the whole payoff, is about 80 px wide at 1080p.
   Stick and Dot hold the same "sleeve" pose from 86 to 91 s.
   — Fix: centre and tighten `highWide` so the characters are at least 35 % of frame height and the sky is under 25 %.
   Add cuts on bar lines: 86 s a low shot of the sea coming in; 88–90.5 s a close shot on the channel and moat as it
   fills and stops (soft slap at 90.5); 92 s a medium shot on the cheer. Give Stick a lean or a point and Dot a small
   flinch while they wait, so they aren't frozen.
3. **[owner: animator] 52.5–55 s — the giant wave is a flat slab.** It's a teal trapezoid with a row of foam
   "pearls" along the top. It slides in sideways and never curls, peaks or towers. Stick holds one stiff pose for
   1.5 s on the bucket. In 9:16 the slab is better, but still has no lip.
   — Fix: raise it from the bottom and back (show the draw-back first), and curl the lip over the castle at the peak
   (54.8 s). Add spray streaks. On "Oh." (54.0 s) Stick leans back with his arms up and wobbles on tiptoe.
4. **[owner: animator] 55.0–56.0 s — the crash frame is mush.** For about a second the whole screen is overlapping
   translucent white ovals that look like clouds or eggs. The bucket floats in the sky, and in 9:16 Stick shows
   through as a ghost.
   — Fix: 3–4 frames of solid white-teal splash with radial spray strokes, then a hard cut to the aftermath on the
   `bucketThunk`. Show the bucket arc against the sand, not the sky.
5. **[owner: animator] 56–60 s — the aftermath doesn't match the script.** Stick should be sitting in a puddle with the
   bucket on his head. He actually stands or crouches with straight legs over the ruin. The puddle ring is missing,
   and Ember isn't readable floating past on the spade.
   — Fix: hips on the sand, knees up, arms limp, with a teal puddle ellipse around him. Ember rides the spade across
   the foreground from left to right between 57.0 and 59.5 s.
6. **[owner: animator] 107.5–109 s — Stick and Dot merge into one blob.** Dot stands in front of Stick, their heads
   overlap, and the SEAGULL sign's pole runs straight across Dot's head. The same pole-across-head happens with the
   TIDE sign at 50.5–52 and 58–60 s, in both formats.
   — Fix: keep at least one head width between Stick and Dot. Dot holds the sign pole beside his body, so the pole
   ends at the bottom of the sign and never crosses the head.
7. **[owner: animator] 0–1.2 s — the hook isn't the promised close shot on the spade.** Stick's head is cut off by the
   top of the frame, and the spade is a small prop on the right. The THUNK has nothing big to land on.
   (Pacing numbers pass: the movement and sound are there.)
   — Fix: put the spade in the foreground at 40 % or more of frame height as it stabs in on frame 1, with Stick's
   foot landing beside it. Ember drops in at 0.8 s, then the pull back.
8. **[owner: animator] Thumbnail (`score.thumbnail` = 53.0) — the wave isn't in the frame yet.** At 53.0 s Stick is on
   the bucket with no wave behind him and no "!". The thumbnail would show something that isn't that moment.
   — Fix: set the thumbnail to about 54.6 s (wave towering, "!" up). Re-check the frame after note 3 lands.
9. **[owner: animator] 10–50 s wide shots — Dot is too small.** He's about 10 % of frame height in the top-left corner,
   which is a speck on a phone, so the setup (Dot reading, the shell line) is lost. Stick, at about 29 %, is fine.
   — Fix: bring Dot and the towel 30–40 % closer to camera, or add one 2 s cutaway to Dot at 18–20 s (the shrug) so
   the TIDE payoff has a setup.
10. **[owner: animator] All 16:9 captions — about 5 % of frame height, smaller than the bible's "big".**
    — Fix: scale the 16:9 captions to about 1.35×. The 9:16 captions are fine.
11. **[owner: animator] 110.5–113 s end card — subtitle contrast is 2.0–2.8:1 (QA).**
    — Fix: use a darker teal (#1F7A70) for "Episode 1: Stick Builds a Sandcastle" and "Stick & Dot", and finish the
    fade-in by 111.0 s.
12. **[owner: writer] Title option 2, "The Sea Knocked Down My Sandcastle Three Times" — "My" reads as a real person's
    vlog, but this is an animated story.**
    — Fix: "The Sea Knocked Down Stick's Sandcastle Three Times". Options 1 and 3 are honest as written.
13. **[owner: sound] 54.0 s "Oh." sits only +8 dB over the roar.** It reads, but it's the weakest line.
    — Fix (optional): duck the `surfRoar` an extra 3 dB for 0.5 s under it.

The Short (10–60 s, 9:16) stands alone: three "Easy."s, three rising waves, and the TIDE sign on its own vertical shot.
Captions sit in the top safe area. It inherits notes 1, 3, 4, 5 and 6, and the crash (note 4) is its worst moment.

## Halal
- **Sound:** passes. `song.js` builds everything from filtered noise, `hit`, `grains` and Kokoro speech. There are no
  oscillators, notes or Genre presets. The only imports from `instruments.js` are `noiseSweep` and `scribble`, both
  band-passed noise. The gull calls are gliding band-passed noise (rulings.md, ep 01). Nothing is a tune or a beat.
- **Voices:** passes. `am_michael`, `bm_lewis` and `bm_george` are all male; Ember is silent.
- **Faces:** passes on what is drawn. In full-res close-ups, the heads of Stick, Dot (inside the hood), Ember and the
  gull are plain filled shapes with no marks. Doubtful case: the shells beside the heads look like eyes (note 1),
  and so do the sign poles crossing heads (note 6). Taking the cautious side ("leave what makes you doubt"),
  **both must be fixed before delivery.**
- **Themes:** passes. No forbidden items, no romance, no mockery. The slapstick is harmless, and the episode is framed
  as a story. "Alhamdulillah" comes sincerely at the success, not as a punchline.
- **Titles and thumbnail:** fix note 12 (the "My" title) and note 8 (the thumbnail time). Make sure the description
  says "Animated and voiced with AI tools."

## Verdict
**FAIL.** The story, sound and halal audio are solid. Notes 1–6 have to land first: the shells that look like eyes,
the 29 s single-shot payoff, the slab wave and mushy crash, the aftermath pose, and the merged Stick and Dot at the
end. Re-review after the animator's pass.
