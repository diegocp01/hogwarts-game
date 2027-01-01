#!/bin/bash
# Recut the 71-second master at its existing keyframes. Keep the player's
# recordings, the unoccupied interior views, the night title and all audio.
set -euo pipefail
[[ $# -eq 4 && -f "$1" && -d "$2" && -d "$3" && ! -e "$4" ]] || {
  echo 'Supply the previous master, hud/takes directory, cine/kit directory and a new output path.' >&2
  exit 1
}
sourceMovie=$1
hud=$2
cine=$3
output=$4
stage=$(mktemp -d)
trap 'rm -f "$stage"/{old,new}[0-7].mp4 "$stage"/{cuts.txt,cloth.cube}; rmdir "$stage"' EXIT
frames(){
  ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1"
}
# Each row is a list of JPEG filename prefixes, start indices and lengths.
opening=("$cine/lake-" 0 113)
hall=("$hud/hall/" 1 110)
flight=("$hud/mount/" 1 128 "$cine/wings-" 0 110 "$cine/bank-" 0 47)
match=("$cine/pitch-" 0 78 "$hud/match/" 1 104 "$cine/teams-" 0 77
       "$hud/match/" 322 374 "$cine/catch-" 0 105)
check_inputs(){
  local i file
  while (( $# )); do
    for ((i=$2; i<$2+$3; i++)); do
      printf -v file '%s%04d.jpg' "$1" "$i"
      [[ -s "$file" ]] || { echo "Missing capture: $file" >&2; exit 1; }
    done
    shift 3
  done
}
check_inputs "${opening[@]}" "${hall[@]}" "${flight[@]}" "${match[@]}"
[[ $(frames "$sourceMovie") = 2130 ]] || { echo 'Expected a 2130-frame master.' >&2; exit 1; }
ffmpeg -n -v error -i "$sourceMovie" -map 0:v -c copy -f segment \
  -segment_frames 113,347,457,782,1067,1275,2013 -reset_timestamps 1 "$stage/old%d.mp4"
counts=(113 234 110 325 285 208 738 117)
for i in "${!counts[@]}"; do
  [[ $(frames "$stage/old$i.mp4") = "${counts[i]}" ]] || {
    echo "Master keyframes do not match shot $i" >&2; exit 1;
  }
done

encode=(-n -v error -xerror -filter_complex_threads 6)
video=(-map '[v]' -an -r 30 -c:v libx264 -preset veryfast -threads 8 -crf 16 -g 60
       -maxrate 110M -bufsize 180M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709)
shots(){
  local section=$1
  shift
  local inputs=() graph='' streams='' n=0
  while (( $# )); do
    inputs+=(-threads 3 -framerate 30 -video_size 3840x2160 -start_number "$2" -i "$1%04d.jpg")
    graph+="[$n:v]trim=end_frame=$3,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[s$n];"
    streams+="[s$n]"
    n=$((n+1))
    shift 3
  done
  # Keep the match and replay edit points independently seekable.
  if [[ $section = 6 ]]; then inputs+=(-force_key_frames 2.6,6.066667,8.633333,21.1); fi
  ffmpeg "${encode[@]}" "${inputs[@]}" -filter_complex "${graph}${streams}concat=n=$n:v=1:a=0[v]" \
    "${video[@]}" -frames:v "${counts[section]}" "$stage/new$section.mp4"
}

# Match only the saturated red cloth in the two original screen recordings.
# Restrict the adjustment to the rider and feather it out before gold, skin,
# wood or grey stone. Preserve the highlights in the folds of the robe.
LC_ALL=C awk '
function fade(x) { return x<=0 ? 0 : (x>=1 ? 1 : x*x*(3-2*x)) }
BEGIN {
  n=33
  print "LUT_3D_SIZE",n
  for(k=0;k<n;k++) for(j=0;j<n;j++) for(i=0;i<n;i++){
    r=i/(n-1); g=j/(n-1); b=k/(n-1)
    w=fade((r-.09)/.18)*fade((r*.49-g)/.11)*fade((r*.59-b)/.09)*fade((r*.25-g+b)/.085)
    printf "%.6f %.6f %.6f\n",r*(1-.24*w),g+w*(.126*r-.48*g),b+w*(.072*r-.62*b)
  }
}' > "$stage/cloth.cube"
for i in 1 5; do
  (cd "$stage" && ffmpeg "${encode[@]}" -threads 5 -i "old$i.mp4" -filter_complex \
    '[0:v]split[base][rider];[rider]crop=1088:768:1376:1168,scale=in_range=tv:in_color_matrix=bt709:out_range=pc,format=gbrp,lut3d=cloth.cube,scale=in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p[cloth];[base][cloth]overlay=1376:1168[v]' \
    "${video[@]}" "new$i.mp4")
done
shots 0 "${opening[@]}"
shots 2 "${hall[@]}"
shots 4 "${flight[@]}"
shots 6 "${match[@]}"

for i in "${!counts[@]}"; do
  part="new$i.mp4"
  if [[ $i = 3 || $i = 7 ]]; then part="old$i.mp4"; fi
  [[ $(frames "$stage/$part") = "${counts[i]}" ]] || { echo "Wrong frame count in $part" >&2; exit 1; }
  printf "file '%s'\n" "$part" >> "$stage/cuts.txt"
  LC_ALL=C awk -v n="${counts[i]}" 'BEGIN { printf "duration %.6f\n",n/30 }' >> "$stage/cuts.txt"
done
ffmpeg -v warning -xerror -n -f concat -safe 0 -i "$stage/cuts.txt" -i "$sourceMovie" \
  -map 0:v -map 1:a -c copy -movflags +faststart -metadata title="Hogwarts · First Flight" "$output"
[[ $(frames "$output") = 2130 ]]
