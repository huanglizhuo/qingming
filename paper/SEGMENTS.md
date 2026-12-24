# 清明上河图 paper scroll: work plan for the segments

Goal: the other six parts of the scroll, built the way 虹桥 (the bridge) was built, and one web page that travels
along the whole scroll. 虹桥 is the reference for look, construction and level of detail.

## Scope since 2026-12-24 02:10 (overrides everything below)
Only the scenes are to be modelled. No film(), no storyboard, no mp4, no sound work: skip step 7 of the work order and
every mention of a 10 s clip. Small life through `K.onStep` stays.

## Decisions the user approved
- Everyone is redrawn as layered paper; nothing is cut out of the scan. Figures follow the painting: place, pose, act.
- Light, slightly warm tint; 石青 and 赭石 clothes; 朱红 only as an accent. Same light, lens and grade as 虹桥.
- The painting stays visible on the ground; pieces stand up where they are painted.
- Buildings, bridges, boats, carts are folded paper structures. The user's Blender models are not imported.
- Page view stays at pitch 41. A film shot may go lower (28 at the least). 16:9.
- Smoke puffs looked like snowballs and are banned.

## One coordinate system
`source/scroll.png` is 29587 x 1400. `source/bridge.jpg` is exactly its crop starting at x = 12600.
Full-size scroll px (X, Y) -> half-size bridge px ((X - 12600) / 2, Y / 2) -> `at()` as in the bridge scene
(33 full px = 1 unit, turned 11.6 deg about [1160, 290]). Every segment uses this same world frame, so segments join.

## Segments (a painted thing belongs to the segment its foot is in; X in full scroll px)
| file | part | X range | what must be there |
|---|---|---|---|
| segments/city.js | 7a 城内, 孙羊正店 | 0-3900 | 孙羊正店 with its tall 彩楼欢门 and two floors, crossroads crowd, shop signs, sedan chairs, big umbrellas, well-dressed onlookers, ox/donkey carts, near roofs |
| segments/gate.js | 7b 城门, 骆驼, 平桥 | 3900-6800 | city gate tower on its sloped wall with the opening, camel train passing through it, moat, flat railed bridge with people leaning, willows |
| segments/street.js | 6 城外街市 | 6800-10300 | large covered ox carts, sedan party, old gnarled willows, temple gate, shops, wheelwright, near roofs |
| segments/inn.js | 5 脚店和河湾 | 10300-12650 | two-storey 脚店 with guests upstairs, moored cargo boats in the bend, open eatery by the bare tree, near roofs. The 彩楼 itself (X about 13090) is already in the bridge scene |
| (bridge) | 4 虹桥 | 12650-16150 | built |
| segments/wharf.js | 3 汴河码头 | 16150-22700 | big cargo and passenger boats at the bank, boat with the long sweep and its crew, tow line and trackers, porters unloading sacks, riverside eateries, boat under repair or moored alone, big near willow |
| segments/village.js | 2 柳林村口 | 22700-26200 | wedding or tomb-sweeping sedan party with willow on the roof, riders and porters, thick pollard willows, thatched and tiled huts, fields, runaway animal |
| segments/country.js | 1 郊野 | 26200-29587 | donkey train with charcoal, small plank bridge, bare trees, farmsteads, mist and stream |

## What each segment delivers
1. `assets/people/<seg>.json`: figures read off full-size crops: `act`, `u`, `v` (full scroll px of the head), `back`,
   `flip`, plus `kind` for riders, animals, carts. Check it by drawing the marks over the crop and looking.
2. The still: `frames/<seg>.png`, density and finish like `frames/overview.png`.
3. Life: 2-4 calm movements that belong to this part, by turning about creases or travelling as a whole.
4. One event animation (table in the task), and a 10 s clip `frames/<seg>_10s.mp4`, 1080p, 30 fps, with paper sounds:
   the part folds up out of the flat painting, then its event plays.
5. The segment alone at `?seg=<seg>` with viewer controls and a 折叠 button, and inside the whole scroll (the default page).

## Lessons from 虹桥 (faults seen in review; do not repeat)
- Street figures turned side-on to the camera look like strips of paper. Cards stay within about 35 deg of the camera.
- The painting's straight edge and bare silk below it were in view. Edges fade out, and the frame is dressed or framed
  so that no straight edge and no large blank area shows.
- A big structure that snaps up in 0.4 s has no drama. Large things take 2-4 s, in visible stages.
- An event must finish: what sets out to pass through comes out at the other side.
- Heads seen from behind need hair, ears and cap tails, not a black disc.
- Animal and mask faces: few, simple shapes. Boats have blunt boarded bows and sterns.
- Passing numbers do not prove it looks right. Look at the full frame and at 3x crops.

## Rules
- Edit only inside `paper/`. The rest of the repository is the user's: read only. No commits, nothing uploaded.
- One agent owns one segment file, its people file and its frames. `pieces.js`, `kit.js`, `harness.js`, `index.html`,
  `scroll.js` belong to the foundation task: ask for a change in the report instead of editing them. Pieces that only
  one segment needs live in that segment's file.
- Random choices are seeded; motion runs on the harness clock.
- One render at a time per agent: several agents share the GPU.
- Temp files go in the scratchpad, in a folder named after the segment.
- Report honestly: done / partly / not done for each item, what was not checked, every departure from the painting.

## How to build a segment

You own `segments/<seg>.js` (a placeholder is there: replace its `build`), `assets/people/<seg>.json` and `frames/<seg>*`.
Shared files (kit.js, pieces.js, scene.js, scroll.js, harness.js, lib/, index.html) stay as they are.

- `?seg=<seg>` the part alone with viewer controls (the bridge: `?seg=bridge`); `?seg=<seg>&film` its 10 s clip; no query
  (or `?scroll`) the whole scroll.
- Ground is done: `assets/ground/<seg>.jpg` (`python3 tools/make_ground.py` remakes all).

### The contract: `export default { ... }`

| field | |
|---|---|
| `id, name, x:[x0,x1], seed` | as in the placeholder |
| `home:[X,Y]` | painting px the first view looks at; `?scroll`'s camera path passes through it |
| `people` | `null` or `'./assets/people/<seg>.json'`: `[{act,u,v,back,flip,kind}]`, u,v = HEAD in full px |
| `*build(K)` | a generator; `yield` after every few pieces (see below) |
| `view, target, bounds, focus` | optional, world units, `?seg=` only. Defaults: pitch 41 / dist 65 / fov 26, target at `home`, bounds = the segment's painted area |
| `limits, slope` | optional viewer limits `{near,far,west,east,south,north}`; slope defaults to the strip's |
| `film(H, K, mode)` | optional; without it `defaultFilm` (rise right to left, slow push). Use `H.setCameraController`, `H.cue`, `H.fold`; call `fitShadow(c.lights, c.target)` when the camera travels (kit.js `defaultFilm` shows how). `?film=<mode>` passes `mode` |
| `ground(H, K)` | only the bridge uses it (its own page). Leave it out |

```js
import { C, horse } from '../pieces.js';         // builders are not imported: they are K.B.<name>
export default {
  id: 'village', name: '柳林村口', x: [22700, 26200], home: [24450, 700], seed: 106,
  people: './assets/people/village.json',
  *build(K) {
    K.put(23600, 500, (pr) => K.B.hut(pr, { w: 8 }), { yaw: 0.1 });   // X, Y = painting px of the foot
    K.claimArea(...K.full(23600, 500), 8, 5);                          // no figure inside it
    yield;
    K.pollard(23900, 700, 1.1, 0); K.bareTree(24800, 420, 1, 2);
    K.card(24300, 800, horse({ rider: { pose: 'fold', top: C.blue } }));
    yield;
    K.people();                                                        // everyone in the json
    K.onStep((t) => { /* 2-4 life movements */ });
  },
};
```

### kit.js (`K`)

- Map: `K.full(X,Y)` -> world `[x,z]`; 33 px = 1 unit, strip turned 11.6°. `toPainting` is the inverse.
- Place: `K.put(X,Y,(pr)=>node,popupOpts)`, `K.card(X,Y,[pts,paint],popupOpts)`, `K.stall`, `K.umbrella`, `K.table`,
  `K.willow(X,Y,scale,0-2)`, `K.bareTree(X,Y,scale,0-2)`, `K.pollard(X,Y,scale,0-2)`, `K.eatery([x,z],yaw,opts,tables)` (world).
- Figures: `K.people(list?, {drop:95, space:1.15, skip})` (a person may carry its own `scale`, `drop`, `yaw`); one: `K.person(act,{x,z},{flip,back,rider})`. Acts: stand talk walk
  lean point shout pull push offer carry sit eat squat hook, beast, ride, horse, sedan, cart, oxcart, sack, shoulder.
- Repeats: `K.prop(key, () => [pts,paint], popupOpts)` prints once and stamps.
- Room: `K.claim(x,z)`, `K.claimArea(x,z,w,d)`, `K.free(x,z,r)`, `K.wet(x,z)`. Random: `K.rnd()`, `K.pick(list)` only (no Math.random).
- Buildings and boats, `K.B.*(H.cardOpts(x,z), o)`: house, stall, umbrella, boat, cabin, mast, rope, shed, eatery, gate,
  banner, `hut {w,d,wh,rh}`, `xieshan {w,d,wh,rh,c}`, `tower {w,d,h1,h2,sign}` (guests upstairs included),
  `cargoBoat {L,B,h,cover,at,arch}`, rainbowBridge. Origin front centre on the ground, depth goes back (-z).
- New pieces that only your part needs go in your own file, in pieces.js's drawing style. `drawnPiece` cuts only the outer
  outline (lines that close a loop leave solid card) and clips at its w x h box.

### Rules that keep `?scroll` working

- Everything through `K` / `H.popup` / `H.scene`; per-frame code through `K.onStep`, never `H.onStep`. No DOM, window
  listeners, `H.walk` or module-level state that holds three.js objects: a part is built, thrown away and built again.
- `yield` often: one step longer than ~0.1 s is a visible hitch. In `?scroll` card prints are queued and drawn across
  frames after your statement, so do not read a new card's texture or material colour straight away.
- The kit prints one stamp key (`K.prop`, `K.stamp`) once per part and keeps it: its `make()` may not run on a rebuild, so
  put no side effect in it (no `K.rnd` that later placement depends on).
- In `?seg` / `?scroll` the kit turns loose cards to the travelling camera and crossed pairs to 45 deg. Omit `yaw` unless
  the piece has a painted direction; a cross turned by hand wants +-`Math.PI / 4` (at +-0.42 one plane goes edge-on).
- Every piece starts flat; `?scroll` raises its hinge (at once when out of sight) and folds it with the 折叠 button. A
  construction that unfolds itself uses `self: true` and `userData.follow(p)`, as the bridge and boats do.
- `?scroll` calls only `build`: no `ground`, no `film`, and `K.film` is null there.

### Captures

`S=<the scratch folder with the capture scripts; not in this repository>`
- `$S/segcap.sh <seg> [views...]`: 1080p stills in `$S/shots/<seg>/` (`overview`, `time=2`, `"a:look=x,z,dist"` in world units).
- `$S/segclip.sh <seg> [mode]`: the 10 s clip with paper sounds to `frames/<seg>_10s.mp4`.
- Still to deliver: `frames/<seg>.png` (copy your best `overview.png`).
- Without those scripts: `python3 ~/.claude/skills/papercraft/scripts/capture.py <paper> overview --page "index.html?seg=<seg>" --size 1920x1080 --out <dir>`;
  clip: `clip:timeline=10,30 --page "index.html?seg=<seg>&film" --audio`.

## Segment work order (every segment agent)

1. Load the skill: call the Skill tool with `papercraft`. Read this file, `segments/bridge.js` and `assets/people.json`
   (how the bridge's figures are marked), then `kit.js` and `pieces.js`. Look at `frames/overview.png`: that is the bar.
2. Cut the segment out of `source/scroll.png` in overlapping tiles about 900 px wide and look at every one at full size
   with the Read tool. List what is painted, with px positions, before writing code. The painting decides, not memory.
3. Mark the figures (every readable one; drop only those too faint to read), overlay the marks, check, correct.
4. Build large things first, then trees, then figures and props. Leave no blank patch over about 1/6 of the frame unless
   it is open water or road in the painting; those get something from the painting too (a boat, a cart, a traveller).
   No more than three look-alikes in view: vary size, colour, roof, load.
5. Capture the home view plus views that together cover the whole X range (pitch 41, dist 65 and dist 35). Look at each
   at full size and at 3x crops. Fix the worst three things, then repeat, three rounds at most.
6. Check: no page errors, `measure.py` on the overview, no figure in water or inside a wall, no edge-on figures, moving
   things clear of standing ones along their whole path, `?scroll` still loads this part, folds it and removes it.
7. Clip: storyboard first (3-4 lines in the segment file), then render. View a 2 fps contact sheet of the MP4 plus single
   frames at full size around the event. The large pieces rise in stages; the event completes in frame.
8. Deliver `frames/<seg>.png`, `frames/<seg>_wide.png` (contact sheet of the covering views), `frames/<seg>_10s.mp4`.

Report: figure count, pieces, build time, longest build step, done / partly / not done per item, faults you still see,
what you did not check. Keep renders to one at a time. Do not spawn agents. Do not edit shared files.
