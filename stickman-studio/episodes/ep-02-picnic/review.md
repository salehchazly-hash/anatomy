# Review — ep-02 "The Picnic" (3D, round 1)

Checked: `out/sheet.png`, `out/sheet-9x16.png`, and frames pulled from the rendered files: 16:9 at 1 fps for the whole film,
2 fps for 53–59 s, and full-res frames at 0.8, 21.5, 35.5, 57.8 (thumbnail), 81.0 and 96.5 s. In 9:16: every 2 s across
the Short (10–62 s), plus 54.3, 78.5 and 84.6 s. Also `pacing` on the new mux of `ep-02-picnic.mp4`, `levels.js`, a per-line
voice-over-bed measure from the stems, and the `song.js` source.

Measured: -13.9 LUFS, peaks -1 dBFS. Pacing passes every check: first movement 0.2 s, 6 hits in the first 3 s, first text
2.5 s, longest stretch without a cut 6.3 s. Every voice line sits 18–31 dB over the bed.

What works: the apple hook (the red apple reads at once), the chase cam on roll 2 (38–41 s; you can follow the basket and the
spinning Ember the whole way), the crane down to the stone (58–59 s), the stream two-shot (66–71 s), the walk up together,
and the "Bismillah" medium shot.

## Notes (most important first)
1. **[owner: animator-3d] 80–83 s, both formats — the overhead share shot is a tangle, and the basket lid looks like a face.**
   Four black arms cross like spider legs, Stick's forearm passes straight through the apple, and the hands come out as
   paired black ovals. The basket lid fills the bottom of the frame, and its two handle arcs, seen from above, read as two
   frowning mouths on a brown slab. It's an object, not a creature, but the brief says any face-like mark, so take the
   cautious side.
   — Fix: use a 3/4 high shot from behind Dot instead of straight down. Keep the basket out of the foreground, or turn it so
   the handles read side-on as upright loops. Have one person act at a time: Dot breaks the bread, then Stick counts the
   dates, then the pours. No arm may pass through food or another arm.
2. **[owner: animator-3d] 44–56 s — the blanket and bottle float.** The script says they're "under one arm each", but both
   of Stick's arms are raised to hold the stack, so the blanket and bottle hang at his hip, attached to nothing. The
   blanket's yellow block cuts through his thigh (54.3 s in 9:16). — Fix: strap the blanket to his back and hang the bottle
   from the scarf, or have Ember carry the bottle. Nothing may intersect a leg.
3. **[owner: animator-3d] 50–55.5 s, climbLowBehind (known) — Stick is lost against the tree.** His black head and raised
   arms disappear into the dark canopy and look like antlers. The butterfly is invisible: a yellow speck at most, in both
   formats. The three sways are too small to see. — Fix: move the camera about 30° to the side so Stick's head is against
   the sky, push in on the stack so the butterfly is at least 40 px across, and make each sway at least 10° on its rustle.
4. **[owner: animator-3d] 56–58 s and the thumbnail (57.8 s) — you can't follow roll 3 from the high shot.** The basket is
   about 30 px, the flight off the rock never reads, and Stick sliding head-first is small. Dot is seen from behind with
   no hands out, and the "!" is tiny. From this height the steep hill looks flat. As a thumbnail it's mostly empty grass.
   — Fix: bring the camera down and closer, at about (0, 10, -27) with a longer lens, so the basket is at least 80 px and
   its flight has a clear shadow on the grass. Put Dot's reaching hands in the foreground, as the script asks.
   Re-pick the thumbnail after this (or use the 59 s crane frame: the basket on the stone and Stick flat).
5. **[owner: animator-3d] 35–36.5 s — the gust gag doesn't read.** The blanket is a flat yellow card flying in the sky,
   separate from Stick. He doesn't spin twice, and holds the basket calmly in one hand. — Fix: the blanket should open from
   the top of the stack while still attached (corners in his hands), fill like a sail, and pull him round twice on
   the cloth snap. Then the basket drops on the second turn.
6. **[owner: animator-3d] 60–62 s (the end of the Short) and 92–96 s (the button) — the payoffs are too small to see.**
   The leaf landing on Stick's chest and Dot's shoulder drop are invisible in the very wide shot. Ember tumbling down
   the hill is a 6 px speck for 4 s, and the star at 95 s can't be seen. — Fix: at 60.5 s cut to a low close of Stick flat
   on his back as the leaf settles, then end the Short on Dot's shoulder drop (medium shot). For 92–96 s, use a chase cam
   on Ember like roll 2, then end on a close of Ember popping up with the star.
7. **[owner: animator-3d] 96.5 s — the "He likes it." sign is stuck in the ground, not held by Dot, and its text is
   tiny.** Stick's legs pass through Dot's body as they sit, and Stick's hand rests on Dot's hood. The 32 s "Need a hand?"
   sign is also too small to read on a phone. — Fix: Dot holds each sign up beside his body, the sign is at least 18 %
   of frame width, and the text is bold. Seat them at least one body width apart.
8. **[owner: animator-3d] 0–5 s — the hook frame is off-model.** Stick's legs are thick black pillars, and his feet end in
   splayed claw shapes. The basket hangs in the air with no arms holding it. The script's tilt up past Stick to the hill
   never comes; it cuts at 6 s instead. — Fix: give him round shoe caps like the rest of the film, let his hands show on
   the basket at the frame top, and tilt up to the tree before the cut.
9. **[owner: animator-3d] 21–22 s — the staging is a tangent.** From this angle Stick seems to stand on top of Ember on
   top of the bush, and the "?" floats nearer Stick than Ember. The leaf on Ember's leg doesn't show. — Fix: move the
   camera to the side so Ember pops out of the bush, clear of Stick, with the leaf visible on his leg (at least 15 px)
   and the "?" right beside him.
10. **[owner: animator-3d] 9:16 (known) — heads cropped at the frame edge** (around 51–55 and 80–83 s). Also, `headcheck.js`
    skips any head that is partly off the frame (the `continue` on off-frame heads), so those heads aren't checked.
    — Fix: reframe so every head is fully in frame, and make headcheck test the visible part of a cropped head instead
    of skipping it.
11. **[owner: animator-3d] 65–73 s — the turn's key gesture is missing.** Dot never holds out the second handle to Stick:
    at 72 s the basket is on the ground and Stick is standing two body lengths away. — Fix: Dot lifts the basket by one
    handle on "It has two handles." and the other handle stops in front of Stick. Stick takes it on "One each?"
12. **[owner: animator] captions (known).** In 9:16 they sit on the sky and are legible. In 16:9, "Made i—" sits low
    over the yellow blanket. — Fix: move the 16:9 captions up into the safe area over the sky in climbLowBehind, or add a
    darker outline.
13. **[owner: writer] script.md still describes the old business:** "a leaf on its head" (21.0 s) and "the basket on
    his head" (44.0 s). — Fix: update both to the halal changes (the leaf on Ember's leg, the stack held above Stick's
    head) so later agents and the YouTube copy follow the film.

Titles: all three are honest and under 60 characters. The thumbnail needs note 4.
Sound: no notes, apart from the launch hit, which is being fixed already. Every hit I looked at lines up with its picture.

## Halal
- **Sound:** passes. Everything is band-passed noise (birds are sliding Q 8 noise cheeps, never a steady pitch or a
  repeated phrase), plus `I.noiseSweep` (noise) and Kokoro speech. No oscillators or presets. The pour sound follows the
  ep-02 ruling.
- **Voices:** passes: `am_michael`, `bm_lewis`, `bm_george`, all male.
- **Faces on characters:** passes in everything I looked at. Stick, Dot (black head inside the teal hood) and Ember are
  plain in all frames, with no shading, outline or prop forming eyes or a mouth. `headcheck` reports 0 hits, but see
  note 10: heads cropped at the frame edge aren't checked.
- **Doubtful:** the basket lid at 80–83 s looks like a frowning face (note 1). It's an object, so not a rules break,
  but we take the cautious side: fix it.
- **Themes:** passes. Halal food only, fair sharing, "Bismillah" said sincerely before eating, harmless slapstick,
  framed as a story.
- **Titles and thumbnail:** honest. Make sure the description says "Animated and voiced with AI tools."

## Verdict
**FAIL.** Sound, story, pacing and halal on the characters are solid. The picture isn't ready: the face-like basket lid and
the tangled share shot (1), floating and clipping props (2, 7), and the key moments that can't be seen or followed: the
butterfly, roll 3, the gust, the leaf and Ember's tumble (3–6). Re-review after the animator-3d pass.
