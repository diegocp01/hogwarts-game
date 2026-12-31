# Hogwarts · First Flight

![Harry Potter flying across the Black Lake toward the castle and viaduct](First-Flight.jpg)

Fly from the lake, cross the viaduct, skim the four long tables and slip through the open arch above the high table. The opening flight takes about 48 seconds and finishes over the Quidditch pitch. Touch the scene or press a key at any point to take over.

## Play locally

Run `npm start` with Node 18 or later and open [127.0.0.1:4638](http://127.0.0.1:4638/). Use a WebGL 2 browser with hardware acceleration. The server listens on this computer only. All modules, images, fonts and sound are included. No install or build step is needed.

**Press R to hear the flight from the start.** Browsers require a first gesture for audio. The compass opens the flight guide. Each route starts at a chosen approach and travels continuously through the same world. Open the guide again if you lose your bearings.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Fly or walk forward | W | Hold Fly or Walk |
| Slow down, then reverse | S | Hold Brake or Back |
| Turn, climb or dive | Drag the view or use A / D and ↑ / ↓ | Left stick or drag the scene |
| Rise or descend vertically | Space / Shift | ↑ / ↓ |
| Land near a floor or take off | X | Land / Take off |
| Summon the Hippogriff in open air or return to the broom | V | Hippogriff / Broom |
| First person or chase camera | C | Look / Chase |
| Assist steering at the pitch | T | Track / Release |
| Start a house match | J | Guide → House match or Play match at the pitch |
| Leave a match | Esc | Exit or Free flight |
| Watch or skip the last play | P after the result | Replay or Skip replay |
| Guide, controls, lighting, sound | G, ?, L, M | Compass, question mark, sun, speaker |
| Boost, change chase distance, hide interface, fullscreen | B while flying, scroll, H, F | — |

Let go to level out and coast. For a fast dive, pitch down while moving forward. The vertical controls let you hover up the centre of the stairwell. In solo practice, keep flying toward the winged ball to catch it. Track helps steer while you work the throttle. The timer starts when you fly and your best time stays in local browser storage.

## Quidditch

[Open a house match](http://127.0.0.1:4638/?quidditch) or press **J** anywhere. Hold **W** or **Fly** to start. You play Gryffindor’s Seeker against Vesper in green. The golden ring marks the Snitch and turns into an arrow when it leaves the screen. Steering assist starts on. You control the throttle and can steer through a turn, boost with **B**, or press **T** to take full control. Use **C** to switch cameras. The original route from the lake still ends in solo practice.

![The first-person view from the broom at the start of a house match](Quidditch.jpg)

- **Two teams of seven.** [Thirteen simulated riders](src/squad.js) share a single draw for their bodies, brooms, equipment and moving robes per scene pass. Each team fields three Chasers, two Beaters, a Keeper and a Seeker. Chasers choose passing lanes, intercept and shoot at the six hoop centres. Keepers move to block. Beaters return two Bludgers, whose impacts temporarily slow Chasers. A goal scores 10.
- **Rider motion.** The [broom and saddle](src/broom.js) share a curved shaft profile with the grips. The seat supports the hips and the stirrups support the boots. For the thirteen simulated players, lateral acceleration sets the bank angle. Damped springs model how their torsos lean through a turn or under braking. A two-link arm solver keeps the supporting hand planted while the other reaches. Each frame uploads the rigid joint transforms in one small texture. After a [winning catch](Seeker.jpg) Vesper coasts under drag and levels out. These are constrained poses with simplified flight dynamics.
- **The chase.** The [simulation](src/quidditch.js) runs in steps of at most 1/120 second. Both Seekers influence the Snitch’s escape direction. Its bursts weaken as play goes on. The closest eligible Seeker within 1.9 m wins the catch. A short assisted reach brings the ball into the glove, awards 150 and ends play. The higher score wins. Flying far outside the pitch returns you to free flight.
- **First person.** The [gloves and sleeves](src/gauntlets.js) use the rider’s lighting and material shader. Wrist, finger and cuff joints follow speed, bank and the catch. Third person uses the original rider’s two-link arm solver. The [flight reference](https://latent-space-programming.github.io/#quidditch) inspired the viewpoint. The game renders locally from 3D geometry.
- **Replay.** A [512-sample buffer](src/replay.js) keeps rider poses, ball positions and scores in memory. Replay interpolates up to the last 6.5 seconds of this match and slows the catch. Camera angles, cloth, trails and the closing hand are generated during playback. The simulation stays stopped. Starting a new match or leaving clears the replay.

The match is single-player. Only the Seeker is directly playable. The short match duration, steering assist, automatic reach, rival, formations and recovery rules are design choices for this version. No network service is needed.

## Finding the six rooms

Take **Great Hall** in the guide to line up on the court. Try landing with X and walking straight ahead. To reach the **Grand Staircase**, turn right just inside the doors and follow the gallery. Fly up the open centre past the portraits and look for the brass signs. The **Library** is the first west passage, **Defence** lies up the north corridor, and **Gryffindor** is farther up on the west side. Continue through the lantern to the top landing for **Dumbledore’s office**. Each of those four guide routes also shows the full path from the court.

Several upper connections require flight. You can walk on the grounds and inside, including up the entrance steps. Most other buildings remain exterior studies.

## Harry’s Quidditch kit

[Inspect Harry in 3D](http://127.0.0.1:4638/?portrait) on the local server. Drag to orbit and scroll or pinch to zoom. The arrow and + / − keys also work. Pull back to see his [Gryffindor kit and Nimbus 2000](src/rider.js). Choose **Start flight** to begin the lake run.

I ran [Photohuman](https://github.com/super3/photohuman/tree/43bc0b604990d383b2c3f5d2e1f19e7a4cd9fce2) locally on the 1280 × 853 close-up, fitting a Google GNM v4 head and extracting colour and surface relief. I used Blender MCP to refine the [editable mesh](art/Harry.blend), adjust the expression and rebuild the fringe and wire frames. The broom photographs guided the side views, robes and pose. The profile and the back of the head are estimates. The supplied photos, intermediate fits and model weights stay outside the project. The other students are original characters.

The head has **496,897 vertices and 966,452 triangles**, including 351,248 in the skin surface and 360,960 in individual hair strands. Blender stores the painted surfaces and two expression controls, **Blink** and **Look back**. The [loader](src/riderHead.js) unpacks the [10.22 MB asset](assets/harry-head.bin) into GPU attributes. Flight uses the same geometry as the close-up, with one opaque draw and one pass for the curved lenses. The lake reflection reuses the same vertices with a shorter index buffer of 212,197 triangles. The [gold lettering, number 7 and star](src/quidditchKit.js) follow the robe as Harry turns toward the viaduct.

The [portrait build notes](art/README.md) cover the fit, Blender export and [third-party notices](art/NOTICE.txt). The saved scene, game and tests work without the source photograph.

![Two close-ups from the live 3D model showing Harry’s face and the gold POTTER 7 on his back](Quidditch-Kit.jpg)

## Measurements

A continuous Chrome 159 run on an Apple M5 Mac used WebGL 2 through ANGLE Metal, a 1440 × 900 canvas at 1× and a 1302 × 813 scene buffer. Sound was enabled. These browser animation frame timings come from hardware-accelerated headless runs after initial scene assembly. The match was measured separately from the continuous flight. They exclude startup and the guide menu.

| View | Frames sampled | Average FPS | 95th percentile frame interval | Draw calls per frame |
| --- | ---: | ---: | ---: | ---: |
| Opening 10 seconds | 600 | 60.00 | 17 ms | 88–220 |
| Inside the Great Hall | 547 | 60.00 | 17 ms | 39–93 |
| Lake → Hall → pitch | 2,896 | 60.00 | 17 ms | 24–220 |
| Full zoom-out, Guide → Aerial view | 240 | 60.01 | 17 ms | 112–219 |
| First-person house match | 870 | 60.01 | 17 ms | 24–210 |

At full zoom-out, **112 draws** reuse the cached lake reflection and **219 draws** include a fresh reflection. Counts accumulate all Three.js render passes in each frame including postprocessing. The aerial sample lasts four seconds after a 30-frame settle. The longest interval on the measured 48.25-second run was 17 ms, rounded to milliseconds. Harry completed the route without a collision. Returning from aerial view and immediately holding forward with Track enabled produced a solo catch in 1.68 seconds and braked to a hover. The renderer lowers its internal pixel budget after sustained periods below 39 FPS and restores detail when the frame rate recovers. Touch devices start with a smaller shadow atlas. Other GPUs, browsers, screen sizes and power modes will differ.

The first match was measured from the first forward movement until capture, with steering assist on. There were seven passes, two shots and a 160–10 finish. The longest frame interval was 17 ms. Earlier tests found a 117–134 ms stall on the first keypress. Initializing the audio device during scene setup removed that stall in the repeat measurement. Playback still waits for a gesture.

To repeat the castle run, open the game, press R, then run this in the browser console with the tab visible. Leave the controls alone for about 53 seconds.

```js
await (await import('./tools/benchmark.js')).run()
```

Run `npm test` to rebuild the geometry in memory, sweep the routes at 180 Hz, vary frame intervals and test turns, dive speed, landing steps, camera obstruction, wall impacts, retreat and blocked takeoff. [Match tests](tools/match.mjs) cover both winners, field events, pursuit at multiple frame rates, replay interpolation, score preservation, seat clearance and constant arm lengths during braking and turns. Browser play checks also covered flying through the hall manually, walking through the doors, changing mounts, catching the Snitch and listening to the output mix. Match checks covered a win, a loss, a full replay, skipping, rematches and leaving for free flight. Touch checks used a 390 × 844 viewport at 2× and landscape rotation in Chrome on the Mac. Physical phone performance is unmeasured.

## What changed in V2

The starting point was the [original procedural castle](https://github.com/diegocp01/experiments_and_benchmarks/tree/07a7b635ad9eefb091e70210bf9989016da387a0/hogwarts-gpt-6.3-astra-persistent) and [Astra entry](https://astra-games.ycombinator.com/g/hogwarts-castle-2io). It supplied the exterior, Great Hall, Grand Staircase, landscape, sky, vegetation and materials. This standalone version replaces the inspection camera with a playable rider and opens physical routes through the building.

- [Door cutting](src/apertures.js) clips the existing triangles and interpolates their attributes before the new [galleries](src/galleries.js) and rooms are built. The renderer and [collision system](src/solid.js) consume the same openings. A sparse grid indexes 1,244,754 solid faces. Short substeps sweep stacked spheres for the rider and retract the camera against masonry. Cloth, broom tips, feather tips, students, plants and small ornaments can overlap.
- [Flight](src/flight.js) combines pitch-dependent acceleration, drag, banking and separate camera damping. The [Hippogriff](src/hippogriff.js) turns more slowly, glides, lifts on the downstroke and tests the space on each side before extending its wings.
- [177 students](src/school.js) eat, study, gesture and walk along timed paths. Nearby students test their view of the rider before turning their heads. [Joint transforms](src/scholars.js) animate groups on the GPU. The [pitch](src/pitch.js) batches spectators and pennants, with [solo and competitive play](src/snitch.js).
- [Web Audio](src/sound.js) mixes six local recordings generated for this project with Sound. The original score, *On a Rising Thermal*, uses harp, flute, horn and strings. Wind responds to speed, the hall and stands fade with position, and goals swell the crowd, and wingbeats and catches trigger individual cues. No film music is used.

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
