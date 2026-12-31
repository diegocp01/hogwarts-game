#!/bin/bash
# Replace the lake shot only. The first recorded mouse movement starts on
# the next keyframe, so the remaining game captures can pass through as-is.
set -euo pipefail
[[ $# -eq 3 && -f "$1" && -d "$2" && ! -e "$3" ]] || {
  echo 'Supply the 71-second master, opening frames directory and a new movie path.' >&2
  exit 1
}
work=$(mktemp -d)
trap 'rm -f "$work"/{cut0.mp4,cut1.mp4,opening.mp4,edit.txt}; rmdir "$work"' EXIT
frames(){
  ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1"
}
for i in {0..112}; do
  printf -v file '%s/lake-%04d.jpg' "$2" "$i"
  [[ -s "$file" ]] || { echo "Missing frame $i" >&2; exit 1; }
done
[[ "$(frames "$1")" = 2130 ]]
ffmpeg -n -v error -xerror -i "$1" -map 0:v:0 -c copy -f segment \
  -segment_frames 113 -reset_timestamps 1 "$work/cut%d.mp4"
[[ "$(frames "$work/cut0.mp4")" = 113 && "$(frames "$work/cut1.mp4")" = 2017 ]] || {
  echo 'First cut must be a keyframe at frame 113.' >&2
  exit 1
}
ffmpeg -n -v error -xerror -framerate 30 -start_number 0 -i "$2/lake-%04d.jpg" \
  -frames:v 113 -vf 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1' \
  -c:v libx264 -threads 8 -preset fast -crf 15 -g 60 -maxrate 110M -bufsize 180M \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$work/opening.mp4"
printf 'file opening.mp4\nduration 3.766667\nfile cut1.mp4\n' > "$work/edit.txt"
ffmpeg -v warning -n -xerror -f concat -i "$work/edit.txt" -i "$1" \
  -map 0:v:0 -map 1:a:0 -map_metadata 1 -c copy -movflags +faststart "$3"
[[ "$(frames "$3")" = 2130 ]]
