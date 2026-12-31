#!/bin/bash
set -euo pipefail
nvidia-smi --query-gpu=name,driver_version --format=csv
node --version
ffmpeg -version | head -c 1400 || true
ffmpeg -v error -f lavfi -i color=s=3840x2160:r=30 -frames:v 3 -c:v h264_nvenc -preset p6 -rc vbr -cq 16 -spatial-aq 1 -temporal-aq 1 -f null -
npm init -y >/dev/null
npm install --no-audit --no-fund playwright@1.66.1
npx playwright install chromium --only-shell
# Keep Chrome's staging buffers bounded. Each take replays the exact same
# physics ticks up to its first shot without drawing the preceding pictures.
: > cuts.txt
for pair in 0:0 1:2 3:6 7:8 9:10 11:12 13:14; do
  export FIRST=${pair%:*} LAST=${pair#*:}
  echo "Rendering shots $FIRST to $LAST"
  if ! timeout 300 node record.mjs; then
    echo "Restarting this section with fresh browser buffers"
    timeout 300 node record.mjs
  fi
  echo "file 'part-$FIRST.mp4'" >> cuts.txt
done
ffmpeg -v error -y -f concat -safe 0 -i cuts.txt -c copy film.mp4
python3 mix.py
ffprobe -v error -show_entries stream=index,codec_name,width,height,r_frame_rate,nb_frames,duration -of json out/Hogwarts-First-Flight-4K.mp4 >out/streams.json
cat out/streams.json
python3 - <<'PY'
import json
v,a=json.load(open('out/streams.json'))['streams']
assert (v['width'],v['height'],v['r_frame_rate'],v['nb_frames'])==(3840,2160,'30/1','1620')
assert a['codec_name']=='aac' and abs(float(a['duration'])-54)<.1
PY
