# First Flight trailer

This is a capture of the game at 3840 × 2160 and 30 fps. It runs in an isolated copy of the web build. The normal game retains its adaptive resolution, streaming and player controls.

## Shot list

| Time | Picture |
| --- | --- |
| 00:00 | Harry over the Black Lake, viaduct and entrance |
| 00:10.5 | Great Hall, Staircase, library, common room and office |
| 00:24.7 | Hippogriff facing the camera, then banking past the clock tower |
| 00:33 | Pitch, Chasers, first-person pursuit, chase camera and catch replay |
| 00:50.1 | Castle under the moon |

## Make a copy for rendering

From the repository root, run the following commands with Node 22 or later.

```sh
npm run build
stage=$(mktemp -d)
node tools/trailer/stage.mjs "$stage"
echo "$stage"
```

The staging script copies the runtime files, high-detail portrait, audio and camera scripts. It locks the internal colour buffer to the output dimensions, uses four samples per pixel, waits for room lighting, and exposes a camera callback only inside the staged copy. Titles and scores use the game's Cinzel font.

For a contact sheet, run `node record.mjs preview` inside the staged directory. It captures four stills per shot. Set `PLAYWRIGHT_MODULE` to a local Playwright ES module if Playwright isn't installed in that directory. On macOS the preview uses installed Chrome. Use `WIDTH=3840` to sample at delivery resolution. Run `python3 mix.py --preview` with FFmpeg on the path to check the audio separately.

## Full render

On a Linux NVIDIA machine with Node, Python 3, npm, FFmpeg with NVENC, and ffprobe, copy just the staged directory and run `bash render.sh` inside it. This installs Playwright and Chrome Headless Shell. The recorder checks for hardware WebGL. Each section starts a clean browser and simulates the preceding game ticks without drawing them. The encoder receives frames in order and uses the simulation clock even when rendering takes longer than real time.

The edit uses the first seeded match with forward thrust and tracking. The recorder verifies the winning catch and samples the last play from the game's replay buffer. The overlay reads the score from that match. The mix uses the existing six audio assets and the actual times of wing strokes logged during capture.

Collect `out/Hogwarts-First-Flight-4K.mp4`, `out/timeline.json` and `out/streams.json`. The other movies are intermediate files. The scripts neither rent nor release machines. Release any leased machine after downloading the result.

## Gameplay edit

The 71-second gameplay cut keeps the titles and selected shots from the first film. It uses the two local Mac recordings from 2.43.38 PM and 2.43.58 PM on December 31. The drag, ascent, collision at the Clock Tower and approach to the pitch come from the player. The two captures have different window bounds, so the crops in `edit.py` are specific to those files. Their audio is excluded.

`play.mjs` drives actual Chrome mouse and keyboard events on the game running in a disposable directory. It records the whole viewport, including the live HUD. It uses the normal match simulation with assist enabled and checks the winner and the replay state. A pointer follows DOM coordinates, a circle marks each press and the active W key lights up. These recording aids stay in the staged copy.

To rebuild, install Chrome, Playwright, Python 3 and FFmpeg with libx264. Set `PLAYWRIGHT_MODULE` to the absolute path of Playwright’s `index.mjs` if needed. Provide the paths to the original movie and recordings as `FILM`, `SHORT` and `LONG`. From the repository root run the following commands.

```sh
npm run build
stage=$(mktemp -d)
node tools/trailer/stage.mjs "$stage" --hud
(cd "$stage" && node play.mjs --preview)
(cd "$stage" && node play.mjs)
python3 tools/trailer/edit.py "$FILM" "$SHORT" "$LONG" "$stage/takes" "$stage/out"
```

The final file is `out/Hogwarts-First-Flight-Gameplay-4K.mp4` in the staging directory. The intermediate JPEGs and silent picture can be discarded after verification. The 1280 × 720 CSS viewport uses three physical pixels per CSS pixel on each axis. Each full-size capture checks the JPEG dimensions separately from the renderer resolution. The edit skips the initial compositor frame of each tab and preserves the input timing at 30 fps.

## Replace the Hippogriff shots

The 71-second gameplay cut has keyframes at 782 and 1067. This edit replaces the 128 frames of the mount change and 157 frames of the close flyby and bank. Preserve the old master for the audio and the unmodified video packets. The Blender file stays out of the web build. The NVIDIA capture runs the same articulated web mesh as the game.

1. Build the web files. Stage two new directories with `node tools/trailer/stage.mjs hud --hud` and `node tools/trailer/stage.mjs cine`.
2. In the HUD directory, use installed Chrome and run `TAKE=mount node play.mjs`.
3. In the cinematic directory, use the NVIDIA setup from `render.sh` through the Chrome install, then run `FIRST=7 LAST=8 node record.mjs --mount-cut`. The recorder advances the full simulation and encodes just the 157 frames into `part-7.mp4`.
4. Run the following from the project directory with the downloaded flyby. The output name must be new.

```sh
bash tools/trailer/replace-mount.sh Hogwarts-First-Flight-Gameplay-4K.mp4 \
  hud/takes/mount part-7.mp4 Hogwarts-First-Flight-Silverwing-4K.mp4
```

For the December 31 edit the L4 also rendered a separate Cycles studio check. The machine ran for 126 billed seconds (3.226 metered credits, 4 on the receipt). All 2,130 frames decoded. Comparing H.264 packets in Annex B format showed differences only on frames 782–1066. The AAC streams had identical SHA-256 hashes.

## Replace the Quidditch match

Use the 2,130-frame Quidditch master as the input. The capture checks that both rider and camera have passed through the hoop without contact before joining the match. The cut covers 45.100–67.100 seconds. The inputs are 104 frames of joining the match, 77 of the pass, 374 of the chase and result, and 105 of the winning replay. Chrome renders the live HUD takes at a 3× pixel ratio. The two tracking shots use 3840 × 2160 WebGL and the same match seed. The recorder runs the skipped simulation steps to preserve the state of the replay.

Start in the project root with Chrome, Playwright and FFmpeg available. Set `PLAYWRIGHT_MODULE` to the absolute path of Playwright's `index.mjs` if it is installed outside the staging directory.

```sh
npm run build
stage=$(mktemp -d)
node tools/trailer/stage.mjs "$stage/hud" --hud
node tools/trailer/stage.mjs "$stage/cine"
(cd "$stage/hud" && TAKE=match node play.mjs)
(cd "$stage/cine" && FIRST=10 LAST=13 node record.mjs --match-cut)
bash tools/trailer/replace-match.sh Hogwarts-First-Flight-Quidditch-4K.mp4 \
  "$stage/hud/takes/match" "$stage/cine/match" Hogwarts-First-Flight-Hoops-4K.mp4
```

The script requires a new output name. It encodes the 660 changed frames and copies the surrounding video and the complete audio stream. Source recordings, scratch frames and exports stay outside Git.

The match update used local Chrome on Apple M5 Metal. The game finished 160–10 at 18.35 seconds. All 2,130 frames decoded. The H.264 packet hashes differed only at frames 1353–2012 and the AAC stream matched exactly.

## Refresh the riding kit and pitch

The source for this cut is the 2,130-frame Hoops master. Use Chrome, Playwright and FFmpeg as above. Use the same simulation seed for the cinematic and HUD passes. The cinematic capture steps through the complete sequence, saving only the required shots.

```sh
npm run build
stage=$(mktemp -d)
node tools/trailer/stage.mjs "$stage/hud" --hud
node tools/trailer/stage.mjs "$stage/cine"
(cd "$stage/hud" && node play.mjs)
(cd "$stage/cine" && FIRST=0 LAST=13 node record.mjs --kit-cut)
bash tools/trailer/replace-kit.sh Hogwarts-First-Flight-Hoops-4K.mp4 \
  "$stage/hud/takes" "$stage/cine/kit" Hogwarts-First-Flight-Grip-4K.mp4
```

The edit uses 530 tracking frames and 716 HUD frames. The two original player recordings keep the old geometry. A local colour correction targets saturated scarlet on the rider in these 442 frames. The empty interiors at frames 457–781 and night ending at 2013–2129 pass through together with the entire soundtrack. Frame numbering starts at zero. Check the grip at 0:47.93, the match result at 1:02.50 and the replay at 1:05.80.

The 4K captures ran in local Chrome on Apple M5 Metal. The recorded match finished 160–10, with a catch at 18.35 seconds of match time. The [assembled rig check](../check-grips.mjs) sampled 243 poses in the live game. The largest angle between the cuff and forearm in the opening turn was 16.3°. At 80–100% of the reach, the largest angle between hand and forearm was 17.2° in third person and 16.3° in first person. These measurements use the rig axes before perspective projection.

With `npm start` running, execute `node tools/check-grips.mjs` in a second terminal. The test uses the same Playwright and Chrome setup as the recorder. It sweeps the actual hand vertices past the centreline of the grip. The separate `npm test` suite checks the triangles for each finger at rest and during ball contact.

The 71-second release was checked by decoding all 2,130 frames, comparing the 442 retained video packets and full AAC stream with the previous master, and playing the export at 21 positions in Chrome. The presentation timestamps and preserved content matched. [Matched frames from both exports](../../review/grip-comparison.jpg) show the opening, first-person grip and result.

## Closer lake opening

The lake camera uses the reference's vertical spacing between Harry and the tallest spire. It starts at 1.49× and eases to the normal chase lens by 3.65 seconds. A vertical offset keeps the spire in view. Chrome renders the shot at 3840 × 2160 before the title is drawn. No scaling is applied to the type.

To replace just the first 113 frames, use the local Grip master, Chrome, Playwright and FFmpeg as above.

```sh
npm run build
stage=$(mktemp -d)
node tools/trailer/stage.mjs "$stage/cine"
(cd "$stage/cine" && node record.mjs --opening-cut)
bash tools/trailer/replace-opening.sh Hogwarts-First-Flight-Grip-4K.mp4 \
  "$stage/cine/opening" Hogwarts-First-Flight-Close-4K.mp4
```

## Overhand catch and team kit

To keep the closer lake opening, start with the Close master. Use the match capture steps above to generate the HUD and cinematic frames from the updated game. Substitute this command for the earlier match splice.

```sh
bash tools/trailer/replace-match.sh Hogwarts-First-Flight-Close-4K.mp4 \
  "$stage/hud/takes/match" "$stage/cine/match" Hogwarts-First-Flight-Catch-4K.mp4
```

Chrome on Apple M5 Metal rendered the pass, pursuit, result and replay. The assisted run ended 160–10 after 18.35 seconds of match time. All 2,130 frames decoded at 3840 × 2160 and 30 FPS. The AAC stream, presentation timestamps and 1,470 video packets outside frames 1353–2012 matched the Close master. Chrome played samples at 21 positions.

Inspect the result at 1:02.50 and the replay at 1:05.80. The [wrist test](../check-grips.mjs) measures the direction from the glove’s heel to its knuckles against the forearm in 3D. At full extension and throughout the hold, angular error stayed below 0.01° in both camera views. Finger motion, recoil and the fold of the elbow share the same clock during live play and replay. The [comparison](../../review/overhand.jpg) shows the earlier wrist bend on the left and the corrected pose on the right.

## Raised hold

Use the Catch master and fresh match takes from the current build. The `--catch` option starts on its keyframe at 60.267 seconds. It replaces frames 1808–2012 with HUD frames 596–695 and the 105 replay frames.

```sh
bash tools/trailer/replace-match.sh --catch Hogwarts-First-Flight-Catch-4K.mp4 \
  "$stage/hud/takes/match" "$stage/cine/match" Hogwarts-First-Flight-Seeker-4K.mp4
```

The new hold appears in the match result at 1:02.50 and the moving replay at 1:06. The [angle check](../check-grips.mjs) projects each finger’s final joint and tip into the winning camera view. The reference pose measured 14.9°–15.4° below horizontal. The apparent angle varies with rider bank and camera position. The other 1,925 video packets, all presentation times and the audio stream matched the Catch master. The full 2,130 frames decoded and Chrome played samples across 15 positions.
