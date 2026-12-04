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

---

# Round 2 (commit aad187d; masters of 02:25 for 16:9 and 02:36 for 9:16)

Checked: both new masters at 1 fps, plus full-res frames at 0.5, 21.5, 35.6, 36.2, 52.5, 54.6, 56.0, 57.0, 61.0, 62.2, 72.0, 81.0,
82.5, 92.0, 94.0 and 96.5 s (16:9) and 52.5, 56.0, 57.0, 61.0, 61.8, 62.3, 81.0, 92.0 and 96.5 s (9:16). Also 5 fps across 56.4–58.8 s
(the new thumbnail) and 4 fps across 92.5–96 s (Ember's tumble) in both formats.

Round-1 notes:
- **1 fixed.** The share shot is now 3/4 from the side: no arms crossing, nothing through the food, and the basket handles
  read side-on as loops.
- **2 fixed.** The blanket is strapped to Stick's back and the bottle hangs from the scarf.
- **3 fixed.** Stick's head is against the sky, and the butterfly shows (about 30 px; 40 would be better).
- **4 mostly fixed.** The new close follow shot keeps the basket readable. See note 3 below.
- **5 fixed.** The blanket opens as a sail on its cords.
- **6 fixed.** There's a leaf close-up, a chase cam on Ember, and a star close.
- **7 fixed.** The sign is legible, though it stands on a post instead of in Dot's hands. I accept that.
- **8 fixed.** The full figure, hands on the basket, and the tilt up.
- **9 fixed.** Ember pops up clear of the bush, with the leaf on his leg and the "?" beside him.
- **10 one left** (note 4 below).
- **11 fixed.** Dot holds out the handle and Stick takes it.
- **12 fixed.**
- **13 fixed** in script.md.

## Notes
1. **[owner: animator-3d] 93.3–94.4 s, both formats — Ember's feet look like two eyes (HALAL).** The new chase cam sees
   Ember end-on as he tumbles, and his two round black feet sit side by side on the orange square, which is his head.
   It reads as two black eyes. The same happens more weakly at 56.4 s on the falling basket. In the same frames Ember
   squashes to a flat sliver and sinks into the path; in one frame only his two feet show above the ground.
   `headcheck` reported 0 hits here, so it doesn't sample Ember's feet against his body in this shot.
   — Fix: tuck Ember's legs inside the body during any tumble or roll (or colour them orange while airborne), and keep
   the chase cam above and behind him so the underside never faces the lens. Stop the squash at 70 % height, with no
   ground penetration. Extend headcheck to test every frame of 92.5–96 s and 56–58 s, counting black pixels on any
   orange face of Ember's body as a hit.
2. **[owner: animator-3d] 47–55 s, both formats — the sweat drop is shaped like an eye.** It's a symmetric almond with a
   dark outline, standing upright beside Stick's head at head height. That's the classic eye shape. This is a doubtful
   case, and we take the cautious side.
   — Fix: draw a real teardrop (round bottom, single point at the top, tilted about 20°), light teal with no dark
   outline, and set it above the head rather than level with it.
3. **[owner: animator-3d] 56.6–57.2 s — the camera passes through Stick.** At 56.8 s a giant black disc fills a third of
   the frame, and at 57.0 s a black smear (a near-plane-clipped limb) runs down the left side. The new thumbnail (57.0)
   includes that smear; the basket is about 60 px and Stick isn't in the shot.
   — Fix: keep the camera at least 1.5 units from Stick on this move. Then pick a thumbnail frame with the basket in the
   air, Ember on it, Stick sliding with the "!", and Dot's hands, as the script asks. If no single frame has all of
   that, at least basket in the air plus Stick and the "!" (57.8 s has Stick and the "!" but no basket).
4. **[owner: animator-3d] 61.8 s, 9:16 (leafClose) — Stick's head is cut by the right frame edge** (about a quarter of it
   is out). The feet in the same shot still end in split, claw-like prongs.
   — Fix: pan or zoom so the whole head is in frame with about 5 % margin, and use round shoe caps here too.
5. **[owner: animator-3d] minor — 54.6 s:** the butterfly is about 30 px. Scale it to 40 px or more so it reads on a phone.

The Short (10–62.4 s) now ends on the leaf landing and Dot's shoulder drop, then Dot setting off, and it works alone.
Captions in both formats are legible over the sky. Pacing and sound are unchanged from round 1 (they passed).

## Halal (round 2)
- **Sound:** passes (unchanged).
- **Voices:** passes, all male.
- **Faces:** **broken at 93.3–94.4 s** (note 1): Ember's two black feet look like eyes on his orange head.
  The sweat drop shaped like an eye (note 2) is doubtful; take the cautious side. Stick and Dot are clean everywhere,
  and the share shot (round-1 note 1) is clean.
- **Themes:** passes.
- **Titles and thumbnail:** honest, but the thumbnail frame needs note 3.

## Verdict (round 2)
**FAIL.** The blocker is note 1, a face-like mark on Ember, which is an automatic halal fail. Notes 2–4 should land in the
same pass. Everything else from round 1 is fixed, and the film is close to a pass.

---

# Round 3 — final (commit 9139bbb; masters of 03:06 for 16:9 and 03:16 for 9:16)

Checked in both formats:
- 56–58.4 s at 5 fps and 92.5–96 s at 4 fps (Ember).
- 47–55 s at 1 fps (the sweat drop).
- 62.5–65.5 s at 2 fps (Dot's walk).
- Every frame from 91.8 to 92.8 s.
- Full-res frames at 54.6 s (16:9), 57.85 s (16:9, the thumbnail) and 61.8 s (9:16).
- `blackdetect` over both masters.

Round-2 notes:
1. **Fixed (halal).** Ember's legs never show during the tumble (92.7–94.5 s) or on the falling basket (56–58.4 s). There's
   no squash into the path and no black on any face of his body. In the star close (95 s), the one foot sits under the
   body, not on it.
2. **Fixed (halal).** The sweat drop is now a light-teal teardrop with no dark outline, set beside and above the stack.
   It no longer reads as an eye in either format.
3. **Fixed.** No camera passes through Stick at 56.6–57.2 s. The thumbnail at 57.85 s is honest and readable: Stick
   sliding with a big "!" in the foreground, and the basket with Ember and a spiral in the air past the stream.
4. **Fixed.** At 61.8 s in 9:16 the whole head is in frame, the leaf is on his chest, and his feet end in round caps.
5. **Fixed.** The butterfly is about 70 px at 54.6 s.

The knock-on change works: Dot's walk (62.5–65.3 s) goes wide of Stick, nothing clips, and he arrives cleanly at the
stone.

## Notes
1. **MUST-FIX (broken) — [owner: animator-3d] 92.0–92.67 s, both formats — about 20 frames of a camera outside the world.**
   The cut from the hilltop medium shot into Ember's chase cam lands with the camera under or behind the hill surface.
   From 92.03 s about two thirds of the frame is a dark grey void, with the hilltop (Dot, the blanket, the basket) seen
   from below in one corner. Then 92.53–92.67 s is solid black (`blackdetect`: black_start 92.533, end 92.667, in
   both masters). On a phone it looks like a render failure.
   — Fix: start the chase cam above the grass (at least 0.5 units over the surface) from its first frame. Then check
   that no frame between 90 and 97 s is mostly dark (re-run `blackdetect`; the only black should be the end-card fade at
   99.7 s).
2. **Polish — [owner: animator-3d] 57.85 s (the thumbnail).** Stick's pose reads as crawling head-down (back arched,
   knees bent), not sliding on his back as the script says, and the basket is small (about 80 px at 1080p).
   Acceptable as is. Better: roll him onto his back with arms out for 57.6–58.2 s, and push in 10–15 % on this frame.

## Halal (round 3)
- **Sound:** passes (unchanged).
- **Voices:** passes, all male.
- **Faces:** clean. Stick, Dot and Ember have no face-like marks anywhere I checked, including the Ember tumble and
  basket ride at 4–5 fps, the new teardrop, the leaf close, and the near shots at 56–57 s.
- **Themes:** passes.
- **Titles and thumbnail:** honest; the 57.85 s frame shows what really happens.

The halal section is now clean.

## Verdict (round 3)
**FAIL**, on one must-fix only: note 1, the 0.6 s void and black frames at 92.0–92.67 s. It's a camera-start fix plus
a re-render. Once `blackdetect` shows no black before the end card, this passes without another full review. Note 2 is
polish and doesn't block delivery.
