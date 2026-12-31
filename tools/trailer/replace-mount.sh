#!/bin/bash
# Patch the 71-second gameplay master at its existing keyframes.
# Usage: bash replace-mount.sh previous.mp4 takes/mount part-7.mp4 output.mp4
set -euo pipefail
[[ $# -eq 4 && -f "$1" && -d "$2" && -f "$3" && ! -e "$4" ]] || {
  echo 'Supply the original, HUD folder, 157-frame flyby and a new output name.' >&2
  exit 1
}
stage=$(mktemp -d)
trap 'rm -f "$stage"/part-*.mp4 "$stage"/redone.mp4 "$stage"/cuts.txt; rmdir "$stage"' EXIT
frames(){
  ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1"
}
[[ $(frames "$1") = 2130 && $(frames "$3") = 157 ]]
ffmpeg -n -v error -i "$1" -map 0:v -c copy -f segment \
  -segment_frames 782,1067 -reset_timestamps 1 "$stage/part-%d.mp4"
[[ $(frames "$stage/part-0.mp4") = 782 && $(frames "$stage/part-2.mp4") = 1063 ]]
ffmpeg -n -v error -xerror -threads 4 -filter_complex_threads 6 \
  -framerate 30 -video_size 3840x2160 -start_number 1 -i "$2/%04d.jpg" -threads 4 -i "$3" \
  -filter_complex '[0:v]trim=end_frame=128,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[a];[1:v]trim=end_frame=157,setsar=1,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]' \
  -map '[v]' -an -r 30 -frames:v 285 -c:v libx264 -preset veryfast -threads 8 -crf 16 -g 60 \
  -maxrate 110M -bufsize 180M -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$stage/redone.mp4"
[[ $(frames "$stage/redone.mp4") = 285 ]]
cat > "$stage/cuts.txt" <<'CUTS'
file 'part-0.mp4'
duration 26.066667
file 'redone.mp4'
duration 9.5
file 'part-2.mp4'
CUTS
ffmpeg -v warning -xerror -n -f concat -safe 0 -i "$stage/cuts.txt" -i "$1" \
  -map 0:v -map 1:a -c copy -movflags +faststart -metadata title="Hogwarts · First Flight — Silverwing" "$4"
[[ $(frames "$4") = 2130 ]]
