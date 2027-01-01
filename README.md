# Hogwarts · First Flight

![Harry Potter flying across the Black Lake toward the castle and viaduct](First-Flight.jpg)

Fly from the lake, cross the viaduct, skim the four long tables and slip through the open arch above the high table. The opening flight takes about 48 seconds and finishes over the Quidditch pitch. Touch the scene or press a key at any point to take over.

[Compare the robe and castle](review/clarity.html) · [Lighting and moving landing](review/campus.html) · [Performance](#flight-detail) · [Earlier room bakes](review/rooms.html)

## 4K gameplay trailer

The 71-second **Hogwarts-First-Flight-Seeker-4K.mp4** combines two player recordings with [new game captures](tools/trailer/README.md#raised-hold) of the lake, Great Hall, Hippogriff and House match. The HUD, score and steering assist come from the running game. Chrome captures use scripted input with a pointer, click ring and key highlight. The two original recordings keep their mouse movement and original models, with a colour adjustment to the robe. The 3840 × 2160, 30 FPS edit keeps the previous soundtrack, empty interiors and night ending. The movies stay local.

The [opening frame](review/opening.jpg) starts at 1.49× magnification. The [trailer camera](tools/trailer/README.md#closer-lake-opening) widens smoothly over 3.65 seconds as Harry turns toward the castle. The game camera is unchanged.

At 0:45 Harry clears the open centre of the hoop. Watch [Avery receive the pass](review/quaffle.jpg) at 0:49 and [Harry close his right hand over the Snitch](review/snitch.jpg) at 1:05. The elbow draws back to absorb the catch. The left hand stays on the shaft. [Compare the previous hold and the raised Snitch](review/raised-catch.jpg).

The original 54-second local movie, `Hogwarts-First-Flight-4K.mp4`, stays out of Git and the web download. The [trailer tools](tools/trailer/) run the game at fixed time steps. The edit combines the live chase camera, a first-person pursuit, custom tracking shots and the game's replay of a completed match. The lake approach, viaduct and Hall are sped up. The score and sound effects come from the game.

## Hippogriff

![The silver Hippogriff and Harry over the lake, 30.37 seconds into the gameplay edit](review/hippogriff.jpg)

[Start in the saddle](http://127.0.0.1:4638/?hippogriff) or press **V** over open ground. The three supplied reference stills informed the silver-grey coat, hooked bill, dark-tipped wings, forefeet and mottled throat. The feather patterns, flight pose and proportions are interpretations. The [Blender source](art/Hippogriff.blend) has nine editable mesh objects, a Cycles material and a study camera. The [runtime](src/hippogriff.js) animates the model in a single indexed draw using the existing flight physics. Its six wing stations drive the stroke, with speed-dependent flex and flutter toward the tips. Fine markings are evaluated before deformation to keep them attached to the feathers.

Regenerate the source and packed mesh together with Blender 5.2. The game loads only the 852,307-byte mesh (129,081 vertices, 190,240 triangles). The web build omits the Blender file.

```sh
out=$(mktemp -d)
blender -b -t 6 --factory-startup --python-exit-code 1 -P tools/build_hippogriff.py -- "$out"
cp "$out/Hippogriff.blend" art/
cp "$out/hippogriff.bin" assets/
```

## Play locally

Run `npm start` with Node 18 or later and open [127.0.0.1:4638](http://127.0.0.1:4638/). Use a WebGL 2 browser with hardware acceleration. The server listens on this computer only. All modules, images, fonts and sound are included. No install or build step is needed.

Audio starts automatically when allowed by the [browser](https://developer.chrome.com/blog/autoplay). If the speaker glows gold, tap it or press **M** to enable sound without interrupting the opening. **R** restarts the flight. The game remembers your mute setting. The compass opens the flight guide. Each route starts at a chosen approach and travels continuously through the same world. Open the guide again if you lose your bearings.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Fly or walk forward | W | Hold Fly or Walk |
| Slow down, then reverse | S | Hold Brake or Back |
| Turn, climb or dive | Drag the view or use A / D and ↑ / ↓ | Left stick or drag the scene |
| Rise or descend vertically | Space / Shift | ↑ / ↓ |
| Land near a floor or take off | X | Land / Take off |
| Choose a floor on the brass compass | 1–5 | Tap a destination |
| Summon the Hippogriff in open air or return to the broom | V | Hippogriff / Broom |
| First person or chase camera | C | Look / Chase |
| Assist steering at the pitch | T | Track / Release |
| Start a house match | J | Guide → House match or Play match at the pitch |
| Leave a match | Esc | Exit or Free flight |
| Watch or skip the last play | P after the result | Replay or Skip replay |
| Guide, controls, lighting, sound | G, ?, L, M | Compass, question mark, sun, speaker |
| Boost, change chase distance, hide interface, fullscreen | B while flying, scroll, H, F | — |

Let go to level out and coast. For a fast dive, pitch down while moving forward. The vertical controls let you hover up the centre of the stairwell. In solo practice, keep flying toward the winged ball to catch it. Track helps steer while you work the throttle. The timer starts when you fly and your best time stays in local browser storage.

## Flying into obstacles

Open the [head-on approach](http://127.0.0.1:4638/?impact=wall) or [glancing approach](http://127.0.0.1:4638/?impact=glance). Both start hovering outside the Great Hall. Hold **W** or **Fly** through contact. Release to coast, brake to back out, or turn away. **R** restores the normal opening.

At the pitch, hold **W** or **Fly** to [hit the brass rim](http://127.0.0.1:4638/?impact=hoop) or [clear the centre](http://127.0.0.1:4638/?impact=centre). The collision grid keeps the small triangles around all six rims. A [direct hit](review/hoop.jpg) kicks the broom back with a brief metallic ring and a spray of gold flecks. The [goal tests](tools/hoops.mjs) check 672 points around the rims, the camera path, boosted approaches and the original trailer trajectory.

The [collision grid](src/solid.js) reports the point, outward normal and material under the broom or rider. The [impact solver](src/impact.js) applies restitution to closing speed and limits friction by the normal impulse. A hit away from the saddle also turns the broom. Harry braces, his robe bunches up, and the camera coasts forward within its usual clearance limits. The rider stays mounted. The surface coefficients are tuned estimates. The lake uses the existing minimum flight height and spray, with no underwater simulation.

The impact mix uses six trimmed Sound effects in one 48 KB file. Brass adds three short, decaying tones. Head-on hits layer a wooden knock and a low thud. A fast slide adds a dry scrape, timber rattles, and water splashes. Contact speed sets the volume. The impact event plays once, even when several collision shapes touch the same wall.

In Chrome, holding forward on those two runs gave a rebound from 86 km/h to 20 km/h backwards and a slide from 85 km/h to 64 km/h respectively. Both runs registered one impact and zero camera intersections on desktop and in touch emulation. The [regression tests](tools/impacts.mjs) include straight impacts at 24, 30, 60, 120 and 144 Hz, plus seam, corner, friction, lift and recovery checks.

## Quidditch

[Open a house match](http://127.0.0.1:4638/?quidditch) or press **J** anywhere. Hold **W** or **Fly** to start. You play Gryffindor’s Seeker against Vesper in green. The golden ring marks the Snitch and turns into an arrow when it leaves the screen. Steering assist starts on. You control the throttle and can steer through a turn, boost with **B**, or press **T** to take full control. Use **C** to switch cameras. The original route from the lake still ends in solo practice.

[![Avery receives the worn leather Quaffle](review/quaffle.jpg)](review/quaffle.jpg)

[Snitch replay](review/snitch.jpg) · [First-person catch](review/first-person-catch.jpg) · [Match start](Quidditch.jpg)

The supplied references guided the four recessed grips and scuffed reddish-brown leather, the engraved gold shell and the hinged wings with individual metal vanes. The [materials](src/matchBalls.js) are procedural. All thirteen [supporting players](src/teamFaces.js) have original faces with sculpted profiles, separate eyelids, shaded irises and layered hair. Their [uniforms](src/teamUniform.js) reuse Harry’s cloth and leather materials, glove shapes and strapped forearm guards. A single texture sheet carries their names, numbers and stars across the moving capes.

- **Two teams of seven.** [Thirteen simulated riders](src/squad.js) share a single draw for their bodies, brooms, equipment and moving robes per scene pass. Each team fields three Chasers, two Beaters, a Keeper and a Seeker. Chasers choose passing lanes, intercept and shoot at the six hoop centres. Keepers move to block. Beaters return two Bludgers, whose impacts temporarily slow Chasers. A goal scores 10.
- **Rider motion.** The [broom](src/broom.js) uses one straight axis for the handle, leather grip, brass bands and brush. The supporting wrist meets the heel of the glove above the grip. The seat supports the hips and the stirrups support the boots. For the thirteen simulated players, lateral acceleration sets the bank angle. Damped springs model how their torsos lean through a turn or under braking. A two-link arm solver keeps the supporting hand planted while the other reaches. Each frame uploads the rigid joint transforms in one small texture. After a [winning catch](Seeker.jpg) Vesper coasts under drag and levels out. These are constrained poses with simplified flight dynamics.
- **The chase.** The [simulation](src/quidditch.js) runs in fixed 1/120-second steps. Both Seekers influence the Snitch’s escape direction. Its bursts weaken as play goes on. The closest eligible Seeker within 1.9 m wins the catch. A short assisted reach brings the ball into the glove, awards 150 and ends play. The higher score wins. Flying far outside the pitch returns you to free flight.
- **Hand contact.** The Quaffle leaves and arrives at the animated palm. Its orientation follows the supporting palm while held. A [contact constraint](src/ballContact.js) keeps both spheres outside the pad and fingers as they close. Wrist recoil depends on incoming speed. The reach is assisted and the grip uses an enclosing sphere for each shell. Wing movement is animated. The [contact test](tools/ball-contact.mjs) measures the closest point on the triangles through 65 grip poses per ball and checks passes and holds across 100 seeds.
- **Broom grip.** The [glove mesh](src/gloves.js) wraps the fingers and opposing thumb around the same shaft radius in both views. The left hand sits farther forward. Both Seekers catch the Snitch from above, with the right thumb on the inside. The fingers close around the shell while the wrist follows the forearm. The larger Quaffle uses a separate cupped palm. The [contact test](tools/ball-contact.mjs) checks each digit against the shaft and both balls. The [Chrome test](tools/check-grips.mjs) samples 81 steps each for the opening turn, the reach in both views and three held poses, including portrait first person. It checks the actual cuff and knuckle vertices against the forearm during the hold, then plays a match and measures the fingertip angles in the result screen. The target is 15° below horizontal. With the local server running and Playwright available, run `node tools/check-grips.mjs` to check clearance, cuff alignment and wrist angle.
- **Pitch.** The [grass shader](src/light.js) mixes olive and straw patches with fine, distance-filtered variation. The field lines remain separate from the turf colour.
- **First person.** The [gloves and sleeves](src/gauntlets.js) use the rider’s lighting and material shader. Wrist, finger and cuff joints follow speed, bank and the catch. Third person uses the original rider’s two-link arm solver. The [flight reference](https://latent-space-programming.github.io/#quidditch) inspired the viewpoint. The game renders locally from 3D geometry.
- **Replay.** A [512-sample buffer](src/replay.js) keeps rider poses, ball positions and scores in memory. Replay interpolates up to the last 6.5 seconds of this match and slows the catch. Camera angles, cloth, trails and the closing hand are generated during playback. The simulation stays stopped. Starting a new match or leaving clears the replay.

The match is single-player. Only the Seeker is directly playable. The short match duration, steering assist, automatic reach, rival, formations and recovery rules are design choices for this version. No network service is needed.

With the overhand catch and all thirteen updated riders, a full assisted match averaged **60.0 FPS** at 1440 × 900 and in 390 × 844 touch emulation. Both runs used Chrome 159 on Apple M5 Metal. The 95th percentile frame time was 16.7 ms in each. Encoded response bodies totalled 14.83 MB and 11.99 MB respectively. Separate keyboard and touch runs each lost 10–170, won the rematch 160–20, then played and skipped the replay. Physical phone performance remains unmeasured.

## Finding the castle rooms and Hagrid’s Hut

Take **Great Hall** in the guide to line up on the court. Try landing with X and walking straight ahead. To reach the **Grand Staircase**, turn right just inside the doors and follow the gallery. Fly up the open centre past the portraits and look for the brass signs. The **Library** is the first west passage, **Defence** lies up the north corridor, and **Gryffindor** is farther up on the west side. Continue through the lantern to the top landing for **Dumbledore’s office**. Each of those four guide routes also shows the full path from the court.

**On foot**, follow the same gallery from the Hall to the brass compass at the bottom of the staircase. Stand on it and choose **1** Great Hall, **2** Library, **3** Defence, **4** Gryffindor or **5** Office. The landing carries you through the stairwell and turns to face the corridor. Walk forward to enter the room. To return, walk back onto the compass. The moving landing and these connections are invented for the game. Most other buildings remain exterior studies.

To try the landing quickly, choose **Guide → Grand Staircase** and land with **X**. To catch a conversation, slow down near a pair of students in the [library](http://127.0.0.1:4640/?room=library). The **?** menu remembers your subtitle preference.

Choose **Guide → Hagrid’s Hut** or tap the gold pin in **Aerial view**. The 12-second flight follows the wooden bridge and the standing stones to the pumpkin patch. [Start at the final approach](http://127.0.0.1:4640/?room=hut) in the preview build. Hold **W** to fly through the porch, or press **X** to land and walk in. On touchscreens, tap **Land** and hold **Walk**. Turn left inside to visit the storeroom.

[View the hut](review/Hagrids-Hut.jpg) · [Find it on the map](review/Hagrids-Hut-map.jpg)

At commit `7142a14`, the full aerial view measured **60.0 FPS and 113–221 draw calls** over 240 frames in Chrome at 1440 × 900 on an Apple M5. Entering by broom with the keyboard and on foot with touch controls produced zero camera contacts. The desktop hut link loaded 13.82 MB and the 390 × 844 touch emulation loaded 10.99 MB at the lake before opening the guide. Both sizes count encoded response bodies from a fresh browser context.

The route follows the [Studio Tour’s description of the bridge and stone circle](https://www.wbstudiotour.co.uk/it/the-experience/explore-the-tour/sets/the-hogwarts-bridge/). The [official location guide](https://www.harrypotter.com/fact-file/locations/hagrids-hut), [Glencoe filming location](https://www.glencoescotland.com/about-glencoe/harry-potter/) and [Warner Bros. location photographs](https://www.warnerbros.co.jp/harrypotter/feature/locations/) informed the forest setting, roof shapes, chimney and garden. I chose the precise spot on the west slope, dimensions, furniture and doorway clearances to fit this terrain and allow a broom through. The hut combines baked light with live daylight and fire effects.

## Harry’s Quidditch kit

[Inspect Harry in 3D](http://127.0.0.1:4638/?portrait) on the local server. Drag to orbit and scroll or pinch to zoom. The arrow and + / − keys also work. Pull back to see his [Gryffindor kit and Nimbus 2000](src/rider.js). Choose **Start flight** to begin the lake run.

I ran [Photohuman](https://github.com/super3/photohuman/tree/43bc0b604990d383b2c3f5d2e1f19e7a4cd9fce2) locally on the 1280 × 853 close-up, fitting a Google GNM v4 head and extracting colour and surface relief. I used Blender MCP to refine the [editable mesh](art/Harry.blend), adjust the expression and rebuild the fringe and wire frames. The broom photographs guided the side views, robes and pose. The profile and the back of the head are estimates. The supplied photos, intermediate fits and model weights stay outside the project. The other students are original characters.

The head has **496,897 vertices and 966,452 triangles**, including 351,248 in the skin surface and 360,960 in individual hair strands. Blender stores the painted surfaces and two expression controls, **Blink** and **Look back**. The [loader](src/riderHead.js) uses the [10.22 MB full asset](assets/harry-head.bin) for the close-up viewer. Flight uses a [1.85 MB mesh](assets/harry-flight.bin) built from the same painted vertices with the existing 212,197-triangle reflection topology and all 6,912 lens triangles. The lake uses just the opaque group. The [gold lettering, number 7 and star](src/quidditchKit.js) follow the robe as Harry turns toward the viaduct.

The [portrait build notes](art/README.md) cover the fit, Blender export and [third-party notices](art/NOTICE.txt). The saved scene, game and tests work without the source photograph.

![Two close-ups from the live 3D model showing Harry’s face and the gold POTTER 7 on his back](Quidditch-Kit.jpg)

## Host build and settings

Run `npm run build` to create `dist/`. Upload its contents to a static host supporting JavaScript modules and WebP. The paths also work under a subdirectory. Run `npm run preview` to check that folder at [127.0.0.1:4640](http://127.0.0.1:4640/). Keep the worker script on the same origin. A host that blocks workers falls back to computing the same lighting on the main thread.

Phones default to [Lite](http://127.0.0.1:4640/?quality=lite). Switch graphics in the controls dialog or use [Full](http://127.0.0.1:4640/?quality=full). Changing modes restarts the flight. Lite reduces render resolution, mirror size, shadow atlas size and texture detail. The two texture sets come from the same source images. Regular play downloads only one set.

## Flight detail

[Drag the divider on five matched views](http://127.0.0.1:4638/review/clarity.html) with `npm start`, or open the [local gallery](review/clarity.html). Each pair shows the same 864 × 624 device-pixel crop. The game ran in Chrome at 1440 × 900 with a 2× device pixel ratio. The camera moved closer for the courtyard view in both versions. The comparison PNGs stay outside the hosted game.

The previous renderer expanded a 1302 × 814 image into a 1574 × 984 canvas on that screen. The browser then scaled it again. Full mode now renders the castle, rider and broom together at 2880 × 1800. That gives the scene **4.89 times as many pixels**. On 1× displays the renderer can sample a 2 × 2 block per display pixel. It limits Full to 5.6 million scene pixels and Lite to 980,000. The game can lower the resolution under sustained load and restore it as performance recovers.

- [Finishing pass](src/finish.js) filters along high-contrast edges and keeps glow off the red wool. Fog, ambient occlusion and soft light run at lower resolutions. A cubic filter reconstructs the image when the game needs a smaller render target.
- [Robe](src/rider.js) uses an 80 × 48 cloth grid, raised gold lettering, a stitched hem and a [woven texture](src/quidditchKit.js) that filters distant threads. The same lanterns and sun shadow maps light Harry and the masonry. The cape has a muted red base and warm gold trim. The fabric weave and worn leather grain are generated at runtime.

To reproduce, serve a build with `npm run preview` and use installed Chrome with Playwright. The captures use a fixed simulation step. The profile runs the game in real time.

```sh
CROPS=1 node tools/clarity.mjs /tmp/flight-crops
GAME_URL=http://127.0.0.1:4640/ DPR=2 ONLY=desktop node tools/profile.mjs /tmp/flight-retina
```

### Matched Retina flight against 2aa1ab5

Chrome 159 on an Apple M5 with ANGLE Metal, fresh browser contexts, no CPU throttling. Both builds completed the lake-to-pitch route without contact and won the match. FPS uses browser frame timestamps before simulation clamping.

| Measure | Merged game | Flight detail |
| --- | ---: | ---: |
| Initial scene pixels | 1302 × 814 | 2880 × 1800 |
| Initial download | 13.870 MB | 13.877 MB |
| Time to first frame | 3.35 s | 1.74 s |
| Opening | 60 FPS | 60.0 FPS |
| Great Hall | 60 FPS | 60.0 FPS |
| Full flight | 60 FPS | 60.0 FPS |
| Worst flight frame | 16.8 ms | 16.8 ms |
| Full match | 60 FPS | 60.0 FPS |
| Worst match frame | 16.8 ms | 16.8 ms |

The final aerial check measured **113–221 draw calls and 60.0 FPS** over 240 frames. These are single runs. During tuning, repeated high-resolution flights averaged 55.6–60 FPS and matches averaged 58.1–60 FPS. One 367 ms match stall triggered a resolution drop. The final controller limits the influence of isolated stalls and retains more detail on high-density displays. Under sustained load the tested Retina viewport can step down to 2116 × 1322 and 1662 × 1039. Frame rate, sharpness and load time vary with device and system load.

## School life and performance

[See the seven before and after pairs](http://127.0.0.1:4638/review/campus.html) with `npm start`. The slider changes only the baked contribution at each fixed camera position.

- [177 students](src/campus.js) follow staggered 168-second cycles of breakfast, lessons, study and supper. They change activities, hurry, give way and react to nearby flight. Some travel between benches, class and the galleries. Others keep their seats. [Conversations](src/conversations.js) use named subtitles, gestures and ambient voices. Individual lines have no voice recordings.
- The [moving landing](src/movingStair.js) connects five stops. Tests walk from the court through the Hall and back from every upper room, then check all 20 ordered pairs of stops. The [clearance tests](tools/clearance.mjs) cover the broom, robes and Hippogriff while banking and turning near obstacles.
- The renderer skips the exterior when the camera is inside enclosed upper rooms. In [152 matched views](tools/cull-check.mjs) at 720 × 450, average draw calls fell from 60 to 16 and triangles from 1,880,274 to 402,305. The comparison found an average of one pixel per view with a summed RGB difference above four. Students stagger sight checks across frames and still turn their heads on every frame.

### Matched flight against 7142a14

Installed Chrome 159 on an Apple M5 with ANGLE Metal, 1440 × 900, fresh browser contexts and a 6× CPU slowdown. Both runs used the same GPU. The route lasted 48.23 seconds and made zero contacts. MB counts encoded response bodies in decimal units. These are individual runs, so small changes in load time may be noise.

| Measure | 7142a14 | 00418f4 |
| --- | ---: | ---: |
| Ready | 8.87 s | 8.76 s |
| Initial download | 13.82 MB | 13.87 MB |
| Through arrival at the pitch | 14.31 MB | 14.36 MB |
| First 10 seconds | 60.0 FPS | 60.0 FPS |
| Great Hall | 51.0 FPS | 60.0 FPS |
| Full flight | 58.3 FPS | 60.0 FPS |
| Worst frame interval | 50.0 ms | 16.8 ms |
| Intervals over 33.4 ms | 27 | 0 |
| Quality levels visited (0 is highest) | 0, 1, 2 | 0 |

Without throttling, the game was ready in 1.67 seconds. The flight and full match each averaged 60.0 FPS with a 16.8 ms worst interval. **Full zoom-out measured 113–221 draw calls and 60.01 FPS** over 240 frames. A separate keyboard test lost 10–160, won 160–20, then exercised replay and exit. The sound check exercised both autoplay policies, checked signal levels and verified mute on reload.

The phone checks used Chrome touch emulation. A physical phone and a lower-end laptop remain untested. On another computer running the preview locally, open [the device benchmark](http://127.0.0.1:4640/?benchmark) and leave the tab in front until you reach the pitch. **Save results** downloads a local JSON report. Taking control or changing tabs cancels the measurement.

### Lighting on the walking routes

The [latest Cycles pass](art/walk-bakes.json) covers Hagrid’s Hut, the entrance and reading galleries, south cloister, school passage, study landing and headmaster’s lantern. The [141 light placements](tools/path-lights.mjs) are artistic estimates. Each 4096² bake used 512 samples and four diffuse bounces. A single Voyager RTX PRO 6000 Blackwell 96 GB at 345 credits/hour ran Blender 5.2.4 with OptiX. Transfer through release took 167.1 seconds, including 158.93 metered seconds. Voyager charged **16 credits** and confirmed zero active leases.

Full maps range from 640² to 2048², with half the side length in Lite. The hut loads within 26 units. Passage maps load on entry or within seven units on approach from the stairwell or grounds. Each keeps live lighting while streaming.

To make fresh inputs, run `node tools/export-rooms.mjs bake/walk --walk` and copy `tools/bake-rooms.py` to that directory. Validate with `blender -b --factory-startup --python-exit-code 1 -P bake/walk/bake-rooms.py -- --walk --check`. Remove only `--check` to bake on a Cycles GPU. Pack with `node tools/pack-rooms.mjs bake/walk/out bake/walk assets/rooms --walk`. The browser commands below use Playwright, installed Chrome and the running preview.

```sh
npm test
GAME_URL=http://127.0.0.1:4640/ CPU=6 ONLY=desktop node tools/profile.mjs /tmp/flight-slow
node tools/cull-check.mjs
node tools/audio-check.mjs
node tools/path-shots.mjs /tmp/walk-views
ONLY=desktop node tools/play.mjs /tmp/campus-play
```

## Interior lighting

[Compare all five rooms](http://127.0.0.1:4638/review/rooms.html) with the development server running, or open [the saved report](review/rooms.html) directly. Pick **Isolate GPU bake** to hold the new real-time effects constant and inspect just the lightmaps. Choose **Fly here** to take control at the selected viewpoint. The regular opening still starts over the lake.

| Start inside | What to look for |
| --- | --- |
| [Defence classroom](http://127.0.0.1:4640/?room=classroom&detail) | Window light across the desks and the step up to the board |
| [Grand Staircase](http://127.0.0.1:4640/?room=stairs) | Cool stone in the window light, warm landings and shadows between flights |
| [Gryffindor common room](http://127.0.0.1:4640/?room=common&detail) | Light falling off behind the seats and moving flames behind the grate |
| [Library](http://127.0.0.1:4640/?room=library&detail) | Pools of light under the arches and on the reading desks |
| [Dumbledore’s office](http://127.0.0.1:4640/?room=office&detail) | A smaller change around the desktop, instruments and recessed shelves |

The [GLB exporter](tools/export-rooms.mjs) preserves the existing geometry, separates light receivers from other shadow casters and adds a second UV set. The [Cycles script](tools/bake-rooms.py) baked the five rooms at 4096² and 256 samples with four diffuse bounces and 210 lights. The window positions follow the game geometry. Lamp power, bounce colours, daylight angles and exposure are estimates. The shadows on static objects stay fixed. People, time of day, metal highlights, [sunbeams](src/sunbeams.js), [dust and candle glow](src/roomAir.js) and [fire](src/fire.js) still run live. The later walking pass adds corridor lighting separately.

One Voyager session used Blender 5.2.4 with OptiX on one RTX PRO 6000 Blackwell 96 GB at 345 credits/hour. [Per-room results](art/room-bakes.json) cover the five bakes. Including transfer and release, wall time was 120.8 seconds. Voyager billed 111.07 seconds and metered 10.643912 credits. The receipt charged **11 credits**. The GPU was released and zero active leases were verified. The earlier Great Hall bake cost 2 credits separately.

[Streaming](src/roomLighting.js) uses distance from the camera to each room’s bounds. It requests a map within 32 game units, or 52 for the Great Hall. Live lighting remains visible during download or on failure. The result fades in over 0.42 seconds. After ten seconds well outside the threshold the game closes the bitmap and frees its GPU texture, keeping the compact UVs for the next visit. Desktop uses 2048² maps for four rooms and 2304² for the staircase. Lite uses 1024² and 1536². The existing Hall keeps its own maps. Each trip only fetches nearby lighting.

[Adaptive quality](src/frameBudget.js) measures actual browser frame intervals before physics clamping. It ignores startup, hidden tabs and long interruptions. A one-second average below 45 FPS reduces the pixel budget, mirror resolution and frequency, and the distance for student detail. The lowest of three levels also drops room particles. Each ten seconds above 55 FPS restores one level. A slow CPU can still miss the frame target.

### Comparison with 10a70cc

[Matched captures, complete timings, draw calls and match results](review/rooms.html) were recorded in hardware-accelerated Chrome 159 on an Apple M5 with ANGLE Metal. Loads used fresh contexts on localhost. Desktop ran at 1440 × 900. Phone used 390 × 844 with 2× density and touch emulation. This is a single run per scenario on a 60 Hz display. The slower CPU runs use Chrome DevTools throttling with the same GPU.

| Run | Ready ms | Initial MB | Full run FPS | Worst frame ms |
| --- | ---: | ---: | ---: | ---: |
| Desktop flight | 1807 → 1643 | 14.28 → 13.81 | 60 → 60 | 16.8 → 16.8 |
| Desktop match | 1525 → 1487 | 14.28 → 13.81 | 60 → 60 | 16.8 → 16.8 |
| Phone flight | 1365 → 1380 | 11.06 → 10.97 | 60 → 60 | 16.8 → 16.8 |
| Phone match | 1360 → 1393 | 11.06 → 10.97 | 60 → 60 | 16.8 → 16.8 |
| Desktop 4× CPU flight | 5366 → 5273 | 14.28 → 13.81 | 59.96 → 59.96 | 33.3 → 33.4 |
| Desktop 4× CPU match | 5362 → 5246 | 14.28 → 13.81 | 60 → 60 | 16.8 → 16.8 |

Initial MB counts encoded response bodies by the first animation callback after warm-up. Including estimated headers the new flight transferred **13.84 MB desktop** and **11.00 MB phone** at startup. A complete lake-to-pitch run including the streamed Hall map transferred 14.33 MB and 11.10 MB respectively. The opening ten seconds ran at 60 FPS throughout the comparisons. The Great Hall averaged 60 FPS at normal speed and 59.78 FPS at 4× CPU slowdown on both builds. Neither flight hit a wall. Phone startup took 15–33 ms longer in these samples despite the smaller payload.

All five interiors settled at **60 FPS** in the 4× CPU test. Jumping directly into the staircase initially produced a 33.4 ms frame with a 3072² texture. Repacking the same source to 2304² brought the map from 1.42 to 0.93 MB. The worst entry frame in the repeat was 16.8 ms across all five rooms. The largest direct room link transferred 14.84 MB on desktop. Tests blocked each texture long enough to observe live rendering, then verified fade-in and movement. The library test also checked disposal and reuse. A broken office UV file left live lighting intact.

Under a separate 24× CPU stress test the lowest one-second sample went from 38 to 39.3 FPS. The new build stepped from 1302 × 813 to 1088 × 680 and 885 × 553. Once the slowdown ended it recovered full detail and 60 FPS. This test validates the response to sustained slow frames. It cannot predict performance on a particular laptop or a physical phone.

Full zoom-out used **112–219 draw calls** in both builds over 240 frames, at 59.75 → 60.01 FPS. Keyboard and touch tests each lost 10–160 after a brief start and won 160–20 on the first retry holding forward with tracking. Replay and exit passed. The same inputs on an unobstructed course produced identical yaw, bank, speed and field of view. These measurements predate Hagrid’s Hut. The test suite now covers ten guided routes and both match outcomes. New-player learning time remains unmeasured.

### Reproduce the lighting checks

Playing and hosting need only the included files. To prepare fresh inputs for Blender, use `node tools/export-rooms.mjs bake/rooms`, put `tools/bake-rooms.py` next to the GLBs and run `blender -b --factory-startup --python-exit-code 1 -P bake/rooms/bake-rooms.py -- --check` to validate without baking. A GPU run without `-- --check` writes to `bake/rooms/out/`. Use `node tools/pack-rooms.mjs bake/rooms/out` to encode the runtime maps. The script reduces samples for remaining rooms on runs exceeding 270 seconds.

The following QA commands use Playwright and installed Chrome. Set `PLAYWRIGHT_MODULE` if needed. Run against the build served with `npm run preview`. To repeat the baseline, serve a local copy of commit `10a70cc` on another port and set `GAME_URL` accordingly. Only the new build supports the streaming test and isolated bake.

```sh
export GAME_URL=http://127.0.0.1:4640/
npm test
node tools/profile.mjs /tmp/flight
CPU=4 ONLY=desktop node tools/profile.mjs /tmp/flight-slow
node tools/profile-rooms.mjs /tmp/flight
node tools/stress.mjs /tmp/flight
node tools/check-stream.mjs
node tools/play.mjs /tmp/flight
node tools/room-shots.mjs /tmp/rooms
MOBILE=1 node tools/room-shots.mjs /tmp/rooms-phone
NO_IRRADIANCE=1 node tools/room-shots.mjs /tmp/rooms-live
```

## Earlier Great Hall lighting pass

[Compare the lighting in Chrome](http://127.0.0.1:4638/review/index.html) with the development server running. The [offline comparison](review/index.html) includes a bake-only slider and matched views of the original and improved builds. To fly without the lightmap, use [bake=off](http://127.0.0.1:4640/?bake=off).

- [Export](tools/export-hall.mjs) uses the game geometry after the doors have been cut. [Shared UV charts](src/hallUV.js) cover the floor, inner walls, tables and benches. The GLB contains 725 receiver triangles with two UV sets and 536,652 triangles casting shadows. The remaining surfaces retain their existing lighting.
- [Blender script](tools/bake-hall.py) uses Cycles on a GPU with 64 samples, three diffuse bounces and a 2048² atlas. Window and sconce intensities and diffuse material colours are estimates. The scene keeps live flames, people, specular reflections and time of day. Static contact shadows stay in place as people move.
- One approved Voyager render-lite job used an NVIDIA L4 with OptiX and Blender 5.2.4. At 92 credits per hour, 41.37 billed seconds cost 1.057 metered credits. The receipt charged **2 credits**. Lease through release took 51.6 seconds. The machine was released and zero active leases were verified. That session covered only the Great Hall.

The runtime maps are included. Rebuild the GLB locally with `node tools/export-hall.mjs bake/hall.glb` after creating `bake/`. Put the script next to the GLB and use Blender's `-b --factory-startup --python-exit-code 1 -P bake-hall.py -- --check` for validation without a render. The script writes the GPU result to `out/great-hall.png` when run without the check flag. `node tools/pack-maps.mjs path/to/great-hall.png` transcodes the source maps and bake using Chrome. `node tools/pack-flight.mjs` repacks the existing head. Building for hosting requires neither Blender nor a cloud lease.

## Earlier measurements from ea7d41b to 10a70cc

[Open the screenshots and all frame statistics](review/index.html). Baseline **ea7d41b** and the static build ran in hardware-accelerated Chrome 159 on the same Apple M5 Mac using WebGL 2 through ANGLE Metal. Each cold start used a fresh browser context on localhost. Time runs from navigation to the first animation callback after scene warm-up. The phone tests used a 390 × 844 viewport with touch at 2×. The desktop used 1440 × 900 at 1×. FPS comes from browser frame intervals on a 60 Hz display.

| Run | Ready before → after | Download before → after | Full run FPS | Worst frame |
| --- | ---: | ---: | ---: | ---: |
| Desktop flight | 1954 → 1626 ms | 36.06 → 14.28 MB | 60 → 60 | 16.8 → 16.8 ms |
| Desktop match | 1595 → 1479 ms | 36.06 → 14.28 MB | 60 → 60 | 16.8 → 16.8 ms |
| Phone flight | 1609 → 1319 ms | 36.06 → 11.06 MB | 60 → 60 | 16.8 → 16.8 ms |
| Phone match | 1610 → 1331 ms | 36.06 → 11.06 MB | 60 → 60 | 16.8 → 16.8 ms |

| Scene | Desktop peak triangles | Phone peak triangles | Desktop peak draws | Phone peak draws |
| --- | ---: | ---: | ---: | ---: |
| Opening 10 s | 6,089,784 → 5,342,441 | 5,936,846 → 5,189,503 | 220 → 220 | 192 → 192 |
| Great Hall | 5,273,852 → 4,446,029 | 4,467,351 → 3,720,008 | 93 → 93 | 68 → 68 |
| Full match | 6,113,798 → 3,178,199 | 5,946,244 → 3,028,927 | 211 → 115 | 185 → 106 |

In that earlier build the Hall was included in the initial download for the 48.23-second flight. The rider finished with zero contacts on both runs. The full zoom-out view used **112–219 draws** across 240 frames after a 30-frame settle. The new build recorded 56.02 FPS in one aerial sample. A separate repeat on the original and new builds recorded 60.01 FPS on each, with a maximum rounded interval of 17 ms. A fresh lake reflection accounts for the upper end of the draw counts. The regular lake flight keeps that reflection. Distant water seen from the pitch and Hall uses reflected sky.

The three largest issues were sending the full head and desktop textures to phones, drawing the landscape twice from the pitch, and letting frame timing change match physics. With W or Fly held and tracking on, both baseline matches lost 10–160. Both new matches won 160–10 after 18.38 seconds. The two Seekers still use the same catch distance. A 120 Hz accumulator now samples the rider position at each physics step. Input tests do not measure new-player learning time. A physical phone and a group of new players remain untested.

### Repeat the checks

Run `npm test` to sweep the routes and test wall impact, camera clearance, takeoff, rider geometry, pursuit, both outcomes and replay. The Chrome scripts need Playwright plus installed Chrome. Set `PLAYWRIGHT_MODULE` to an existing Playwright module if it is outside the package. These are optional QA tools. They do not ship in the host build.

```sh
# Serve the static build in another terminal with npm run preview.
GAME_URL=http://127.0.0.1:4640/ node tools/profile.mjs /tmp/flight-new
node tools/play.mjs /tmp/flight-new
node tools/response.mjs > /tmp/flight-new/control.txt
node tools/capture.mjs review/after
BAKE_OFF=1 node tools/capture.mjs review/off
```

For a baseline use a separate checkout and set `GAME_URL` to its server for the profiler and capture tool. Use `BASE=/path/to/checkout node tools/response.mjs` for the corresponding control test. Run `node tools/review.mjs /tmp/flight-original /tmp/flight-new` with both sets of results to refresh the comparison.

## What changed in V2

The starting point was the [original procedural castle](https://github.com/diegocp01/experiments_and_benchmarks/tree/07a7b635ad9eefb091e70210bf9989016da387a0/hogwarts-gpt-6.3-astra-persistent) and [Astra entry](https://astra-games.ycombinator.com/g/hogwarts-castle-2io). It supplied the exterior, Great Hall, Grand Staircase, landscape, sky, vegetation and materials. This standalone version replaces the inspection camera with a playable rider and opens physical routes through the building.

- [Door cutting](src/apertures.js) clips the existing triangles and interpolates their attributes before the new [galleries](src/galleries.js) and rooms are built. The renderer and [collision system](src/solid.js) consume the same openings. A sparse grid indexes 1,311,290 solid faces including pine trunks. Short substeps sweep the rider, broom and mount, and retract the camera against masonry. [Clearance checks](src/flightClearance.js) gather the robe near stone and limit wings across a full beat. These are approximations. Fine folds and feathers can still graze edges. Students, leaves and small ornaments allow overlap.
- [Flight](src/flight.js) combines pitch-dependent acceleration, drag, banking and separate camera damping. The [Hippogriff](src/hippogriff.js) turns more slowly, glides, lifts on the downstroke and tests the space on each side before extending its wings.
- [177 students](src/school.js) eat, study, talk and walk according to their schedules. Nearby students test their view of the rider before turning their heads. [Joint transforms](src/scholars.js) animate groups on the GPU. The [pitch](src/pitch.js) batches spectators and pennants, with [solo and competitive play](src/snitch.js).
- [Web Audio](src/sound.js) mixes the six original tracks and a bank of impact sounds made for this project with Sound. The original score, *On a Rising Thermal*, uses harp, flute, horn and strings. Wind responds to speed, the hall and stands fade with position, and goals swell the crowd, and wingbeats and catches trigger individual cues. No film music is used.

## What the plans establish

The intact campus follows the late-film exterior. The crossed stair flights follow the earlier design. The following references and measurements come from the original castle study.

The primary source is [Nic Henderson’s published film production drawings and construction studies](https://nichenderson.wordpress.com/2015/01/26/film-harry-potter-the-deathly-hallows-parts-1-2-london-uk-2008-2010/). The [miniature layout reproduced by the Harry Potter Lexicon](https://www.hp-lexicon.org/place/atlas-wizarding-world/atlas-of-hogwarts/hogwarts-blueprints/) supplies the whole-campus registration. Where the two layouts differ, the revised general arrangement takes priority for the southern precinct. For example, the terrace in front of the twin towers follows the revised plan.

| Drawing | Details carried into the model |
| --- | --- |
| F1113D | Intact arrangement, entrance axis, lookout, stepped link between buildings E and F, and lake datum |
| F1114C | Recessed porch, steps, cloister walks, matching gatehouses, cobbled cross and four panels of granite chippings |
| F01035A | Viaduct with 20 main spans, 42 upper openings, tapered piers and curved landings |
| F1154 | Great Hall side elevation, stone terrace and pepperpot |
| F1274B | 40-foot interior span and steeply pitched timber roof of the Great Hall |
| F1155 | Boathouse approach with 11 flights, 318 risers and a court 184 feet 6 inches above the lake |

The overview grid runs east along X and south along Z. Y measures height above the entrance court. The [survey transform](src/survey.js) rotates the local nave axis by −36° and uses 0.8635 grid units per foot, approximately 0.353 metres per unit. The [tower diameter study](https://hogwarts4d.home.blog/tag/moving-staircase/) and dimensioned sheets informed the scale. Plan alignment, some elevations, colours, glazing, furniture, distant terrain and landscape are approximate.

The shape and ornament were also informed by [studio model photography](https://static.independent.co.uk/s3fs-public/thumbnails/image/2015/01/27/10/Hogwarts_model_studio_tour.jpg), [the studio sets](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/), [DNEG’s film work](https://www.dneg.com/our-work/harry-potter-and-the-deathly-hallows-part-2) and the Hogwarts 4D studies of the [Astronomy Tower](https://hogwarts4d.home.blog/2021/09/06/starting-the-astronomy-tower/), [covered bridge](https://hogwarts4d.home.blog/2020/06/28/completing-the-wooden-bridge-poa-edition/), [clock](https://hogwarts4d.home.blog/2020/05/02/the-prisoner-of-azkaban-clock/) and [early Grand Staircase](https://hogwarts4d.home.blog/2020/07/09/side-project-complete-ss-cos-grand-staircase/). [Cinesite discusses the later film staircase here](https://cinesite.com/digitalmediaworldharrypotterdeathlyhallows2/).

## What V2 inferred or invented

The drawings do not establish a continuous floor plan for all six rooms. The coordinates below use the original survey grid. Exact passage lengths, levels, openings, furnishings and the flight lines are design decisions.

| Place | Visual or location reference | Interpretation in this model |
| --- | --- | --- |
| Great Hall | [Studio sets](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/) and the drawings above | V1's roof and dining floor remain. The open tracery over the high table creates an exit to the lake. The side door and gallery connect to the tower. |
| Grand Staircase | [Earlier crossing flights](https://hogwarts4d.home.blog/2020/07/09/side-project-complete-ss-cos-grand-staircase/) | Fixed flights around a clear central shaft at X 838, Z 733. The upper shaft, landings and signs serve the new rooms. |
| Library | [Fourth-floor interpretation](https://www.hp-lexicon.org/place/atlas-wizarding-world/atlas-of-hogwarts/hogwarts-castle-fourth-floor/) and [Oxford’s Bodleian spaces](https://visit.bodleian.ox.ac.uk/plan-your-visit/our-spaces) | Timber reading bays, chained books, galleries and a painted ceiling occupy the lower west range at Y 34.54. |
| Defence classroom | [Defence tower study](https://hogwarts4d.home.blog/2019/03/20/the-defense-against-the-dark-3d-arts-tower-plus-the-textures-of-hogwarts/) | A north passage leads to a teaching room at X 812, Z 595, Y 51.81 with a raised desk and suspended skeleton. |
| Gryffindor common room | [Room description](https://www.harrypotter.com/fact-file/locations/the-gryffindor-common-room) and [tower study](https://hogwarts4d.home.blog/tag/gryffindor-tower/) | A southwest turret at X 640, Z 747, Y 69.08 holds the hearth, upholstered chairs, chess set and portraits. The upper west cloister is new. |
| Dumbledore’s office | [Office description](https://www.harrypotter.com/fact-file/locations/dumbledores-office) | A circular room with instruments, portraits and bookcases fits the projecting turret near X 813, Z 725, Y 239. Its entrance through the lantern is conjectural. |
| Quidditch | [Grounds](https://www.hp-lexicon.org/place/hogwarts-school-of-witchcraft-and-wizardry/hogwarts-grounds/), [pitch dimensions](https://www.hp-lexicon.org/place/quidditch-related-places/quidditch-pitch/), [hoops](https://www.harrypotter.com/features/harry-potter-101-quidditch-part-one) and [Snitch design](https://www.harrypotter.com/features/designing-the-golden-snitch) | The western terrace, orientation, sixteen pavilions and flight pattern are original. The oval approximates 500 × 180 feet. The same six hoops serve solo practice and the two house teams. |

The [Hippogriff description](https://www.harrypotter.com/fact-file/creatures/hippogriff) informed the animal’s anatomy. Its plumage, tack and flight behaviour were designed for this world. The original requests are in [PROMPTS.md](PROMPTS.md).

## Image and software credits

- [Three.js r182](https://threejs.org/) under the [MIT licence](vendor/LICENSE). [Cinzel](https://github.com/NDISCOVER/Cinzel) under the [SIL Open Font License](vendor/Cinzel-OFL.txt).
- [Poly Haven CC0](https://polyhaven.com/license) materials by Rob Tuytel — [Medieval Wall 02](https://polyhaven.com/a/medieval_wall_02), [Medieval Wood](https://polyhaven.com/a/medieval_wood), [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) and [Aerial Rocks 04](https://polyhaven.com/a/aerial_rocks_04).
- [Rock Face 03](https://polyhaven.com/a/rock_face_03) by Dario Barresi and Rico Cilliers, [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) by Amal Kumar and [Slate Floor](https://polyhaven.com/a/slate_floor) by Dimitrios Savva.
- [Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky) by Dimitrios Savva, Greg Zaal and Jarod Guest, and [Kloppenheim 03](https://polyhaven.com/a/kloppenheim_03_puresky) by Greg Zaal and Jarod Guest.
- The lunar surface uses the [NASA Scientific Visualization Studio CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/), Ernie Wright (USRA), derived from Lunar Reconnaissance Orbiter imagery.
- The stairwell features 36 public-domain paintings from the [Art Institute of Chicago](https://www.artic.edu/open-access/open-access-images). The [gallery catalogue](Gallery.md) links to the individual works.
