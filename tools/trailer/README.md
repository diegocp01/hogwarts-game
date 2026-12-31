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
