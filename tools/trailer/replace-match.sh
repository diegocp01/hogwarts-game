#!/bin/bash
# Recut the match between the two keyframes of the 71-second gameplay master.
set -euo pipefail
[[ $# -eq 4 && -f "$1" && -d "$2" && -d "$3" && ! -e "$4" ]] || {
  echo 'Supply the previous master, takes/match, cinematic match folder and a new output path.' >&2
  exit 1
}
stage=$(mktemp -d)
trap 'rm -f "$stage"/part-*.mp4 "$stage"/redone.mp4 "$stage"/cuts.txt; rmdir "$stage"' EXIT
frames(){
  ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1"
}
[[ $(frames "$1") = 2130 ]]
ffmpeg -n -v error -i "$1" -map 0:v -c copy -f segment \
  -segment_frames 1353,2013 -reset_timestamps 1 "$stage/part-%d.mp4"
[[ $(frames "$stage/part-0.mp4") = 1353 && $(frames "$stage/part-2.mp4") = 117 ]]
convert='scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1,setpts=PTS-STARTPTS'
input=(-threads 3 -framerate 30 -video_size 3840x2160)
ffmpeg -n -v error -xerror -filter_complex_threads 6 \
  "${input[@]}" -start_number 1 -i "$2/%04d.jpg" \
  "${input[@]}" -start_number 0 -i "$3/teams-%04d.jpg" \
  "${input[@]}" -start_number 322 -i "$2/%04d.jpg" \
  "${input[@]}" -start_number 0 -i "$3/catch-%04d.jpg" \
  -filter_complex "[0:v]trim=end_frame=104,$convert[a];[1:v]trim=end_frame=77,$convert[b];[2:v]trim=end_frame=374,$convert[c];[3:v]trim=end_frame=105,$convert[d];[a][b][c][d]concat=n=4:v=1:a=0[v]" \
  -map '[v]' -an -r 30 -frames:v 660 -c:v libx264 -preset veryfast -threads 8 -crf 16 -g 60 \
  -force_key_frames 3.466667,6.033333,18.5 -maxrate 110M -bufsize 180M \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$stage/redone.mp4"
[[ $(frames "$stage/redone.mp4") = 660 ]]
cat > "$stage/cuts.txt" <<'CUTS'
file 'part-0.mp4'
duration 45.1
file 'redone.mp4'
duration 22
file 'part-2.mp4'
CUTS
ffmpeg -v warning -xerror -n -f concat -safe 0 -i "$stage/cuts.txt" -i "$1" \
  -map 0:v -map 1:a -c copy -movflags +faststart -metadata title="Hogwarts · First Flight" "$4"
[[ $(frames "$4") = 2130 ]]
