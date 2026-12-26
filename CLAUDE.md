# My little kitten (page title: Pocket kitten)
Static files, no build step. `npm start` serves it, `npm test` checks it in a headless browser.

- 1 unit = 10 cm, y up, the cat faces +z and its left is +x. Every bone rests unturned.
- `src/kitten.js` builds the body from smooth shapes (`src/sdf.js`) on `src/skeleton.js`; `src/fur.js` holds the fur, skin and eye shaders.
- `src/rig.js`: a pose is about 60 named numbers with springs; it does leg IK, real steps, tail, gaze, breathing. `src/actions.js`: the tricks. Actions only set targets.
- `src/mind.js`: moods, wandering, attention, hunting the toy, taking treats. `src/toy.js`: feather wand, yarn ball, fish treat. `src/talk.js`: thoughts, understanding and the prompt for Claude. `src/voice.js`: purr and meows, all synthesized.
- `src/world.js`: the places and light. `src/lens.js`: depth of field and tone. `src/app.js`: camera, touch and panels.
- `?fixed` stops automatic quality changes, `?n=` sets the strand count, `window.kitten` is a handle for tests.
- The page must work inside a claude.ai artifact: load nothing from other sites except Google Fonts.
- Models and light data are packed as `.js` with `tools/pack.py`: the artifact host does not give `.glb` or `.bin` files to public visitors.
- `src/gift.js`: the kitten as a present (box, ribbon, opening, bow it wears). Words come from `<script id="gift" type="application/json">` or `#gift&to=&from=&note=&cat=`. Never put a real person's gift words in this public repo.
- Coats are data in `C` in `src/kitten.js`: colors, plus how strongly tabby stripes (`stripe`) and white patches (`socks`) show; `points` switches to the ragdoll pattern. A new coat also needs `assets/<id>.webp`.
- `cabin` has a cat bed (`world.bed`, passed on as `mind.bed`). `Mind.start` puts `bedin` or `bedout` in front of a trick when it belongs on the other side of the rim (`COSY` lists what is done in bed), and keeps the trick in `after`. The bed is a block with `bed: true`, which an action may cross only with `free` set. A present never opens there: the box would stand in the bed.
- Fur: about half the strands are underfur (`aD.w` = 1: short, curly, paler by the coat's `under`), the rest guard hairs; `lock()` makes neighbors lean together. Tips fade out through `alphaToCoverage`, which needs the lens's multisampled target. Strand counts are in `src/app.js`; slow devices thin out on their own.
- A visitor of the other kind: `src/visit.js` (the same file in both projects) runs a second animal with its own mind, body and voice on the same screen. `src/dog/` holds that species, copied from My little puppy and loaded only on inviting. Never edit the copies: change them in their own project, then run `sh tools/visitor.sh ../<other project>` here.
- `mind.pal` is the other animal; `mind.tell()` reaches it and `answer()` is its reply. `mind.trust` is how much a cat trusts the dog. Species number their bones differently: ask by name with `rig.at()` and `rig.turn()`, never with `B` on the other one's rig. `a.out` lets a visitor cross the edge of the room.
- `src/pal.js`: what a kitten does about a puppy, how it answers one, and what it picks when left alone.
