"""Build the second cut. Sources are local, read-only and outside the web build."""
from pathlib import Path
from subprocess import Popen, PIPE, run
import argparse
import json

# All intervals use 30 fps output frames. The match skips the middle of
# the first possession, then plays continuously from the pursuit to Replay.
cuts = [
    # shot, source, start, length
    ('title', 'film', 0, 113),
    ('drag', 'short', 0, 45),
    ('viaduct', 'long', 0, 189),
    ('entrance', 'hall', 1, 110),
    ('interiors', 'film', 416, 325),
    ('ride', 'mount', 1, 128),
    ('wings', 'film', 745, 157),
    ('tower', 'long', 410, 208),
    ('pitch', 'film', 990, 78),
    ('join', 'match', 1, 104),
    ('teams', 'film', 1070, 77),
    ('seeker', 'match', 322, 374),
    ('replay', 'film', 1398, 105),
    ('end', 'film', 1503, 117),
]
timeline = {}
frames = 0
for name,source,first,count in cuts:
    timeline[name] = frames
    frames += count
assert frames == 2130
ff = ['ffmpeg','-hide_banner','-loglevel','error','-xerror']
colour = ['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']

def picture(args):
    # Discard each tab’s first compositor frame while the canvas resizes.
    # Pipe one shot at a time to keep RAM bounded, with a single encoder
    # and one continuous frame clock. Neither MOV contributes desktop audio.
    encoder = ff + ['-n','-f','rawvideo','-pix_fmt','yuv420p','-s','3840x2160',
                    '-framerate','30','-i','pipe:0','-an','-c:v','libx264',
                    '-preset','veryfast','-threads','8','-crf','16','-g','60',
                    '-maxrate','110M','-bufsize','180M']+colour+[str(args.work/'picture.mp4')]
    with Popen(encoder, stdin=PIPE) as out:
        for name,source,first,count in cuts:
            print(name,timeline[name],count,flush=True)
            cmd = ff + ['-threads','4','-filter_threads','5']
            if source in ('film','long','short'):
                cmd += ['-ss',f'{first/30:.8f}','-i',str(getattr(args,source))]
                if source != 'film':
                    # Exclude the wallpaper, rounded corners and window hairline.
                    crop = '3304:1728:44:6' if source=='short' else '3328:1872:32:8'
                    cmd += ['-vf', f'fps=30,crop={crop},scale=3840:2160:flags=lanczos,setsar=1']
            else:
                cmd += ['-framerate','30','-video_size','3840x2160','-start_number',str(first),'-i',str(args.takes/source/'%04d.jpg'),
                        '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709']
            run(cmd+['-an','-frames:v',str(count),'-pix_fmt','yuv420p','-f','rawvideo','pipe:1'],stdout=out.stdin,check=True)
        out.stdin.close()
        if out.wait(): raise RuntimeError('Picture encode failed')

def mix(args):
    timing = {name:start/30 for name,start in timeline.items()}
    layers, filters = [], []
    def layer(stem, at, offset, duration, gain, attack=.008, release=.05, rate=1, cutoff=18000):
        i = len(layers)
        layers.append(stem)
        filters.append(
            f'[{i}:a]aresample=48000,atrim=start={offset},asetpts=PTS-STARTPTS,'
            f'asetrate={round(48000*rate)},aresample=48000,atrim=duration={duration},'
            f'lowpass=f={cutoff},volume={gain},afade=t=in:d={attack},'
            f'afade=t=out:st={duration-release}:d={release},adelay={round(1000*at)}:all=1[a{i}]')
    # One continuous performance underneath the cuts.
    layer('score',0,2.25,frames/30,.81,.44,1.24)
    layer('wind',0,.1,5.9,.69,.18,1.72,1.10,8500)
    layer('wind',4.9,.2,7.7,.79,.93,1.09,1.22,9600)
    layer('wind',11.38,2,4.26,.37,.3,1.66,.9,2650)
    layer('hall',12.51,.4,6.77,.74,1.5,1.3,1,6100)
    layer('hall',17.98,11,8.25,.33,.62,.96,.88,1700)
    layer('wind',25.36,.05,11.8,.62,1.16,1.64,1.01,7400)
    hit = timing['tower'] + (449-410)/30
    layer('wind',35.1,8.1,1.94,.82,.6,.23,1.27)
    # The first frame of contact in the original Clock Tower recording.
    for slot,level in [(1,.49),(2,.68),(4,.25)]:
        layer('impacts',hit,slot*.75,.72,level,.002,.046,.99)
    layer('wind',hit+.06,1,6.18,.69,1.32,1.21,1.13,9900)
    ride=json.loads((args.takes/'mount.json').read_text())
    for event,at,*_ in ride['events']:
        if event=='wing': layer('wings',timing['ride']+(at-1)/30,0,1.04,1,.012,.23,.94)
    # Stroke crossings in the retained section of the first render.
    for frame in [753,780,808,835,873]:
        layer('wings',timing['wings']+(frame-745)/30,0,1.06,1.11,.012,.24,.91)
    # Use the attack of the game's quiet tap for mouse-down accents.
    for frame in [113,346+8,781+30,781+63,1353+29,1534+423-322,1534+692-322]:
        layer('impacts',frame/30,0,.08,.15,.002,.036,2.6)
    layer('crowd',41.51,0,24.57,.66,1.55,2.25,.99,4700)
    layer('wind',47,.1,15.54,.52,.6,1.7,1.02,8600)
    for time in [48.38,50.35,52.55,54.59,57.62,58.74]:
        layer('wind',time,5,1.12,.47,.47,.54,1.39)
    catch=timing['seeker']+(624-322)/30
    layer('capture',catch,0,6.15,.82,.013,2.06)
    layer('crowd',catch,10,4.42,.53,.19,2.62,1.01,7900)
    layer('wind',63.54,9,3.56,.31,.44,.98,1.12,6400)
    layer('wind',66.65,9.4,4.34,.19,.48,1.14,.82,3200)
    inputs = ''.join(f'[a{i}]' for i in range(len(layers)))
    filters.append(inputs+f'amix=inputs={len(layers)}:normalize=0:duration=first,'
                   f'alimiter=limit=0.84:level=false:latency=1,atrim=end_sample={frames*1600}[mix]')
    cmd = ff + ['-n','-filter_complex_threads','4']
    for stem in layers:
        cmd += ['-i','assets/audio/'+stem+'.mp3']
    dest=args.work/'Hogwarts-First-Flight-Gameplay-4K.mp4'
    run(cmd+['-i',str(args.work/'picture.mp4'),'-map',f'{len(layers)}:v','-c:v','copy',
             '-filter_complex',';'.join(filters),'-map','[mix]','-ac','2','-ar','48000',
             '-c:a','aac','-b:a','288k','-movflags','+faststart',
             '-metadata','title=Hogwarts · First Flight — Gameplay',str(dest)],check=True)
    streams=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(dest)],
                          stdout=PIPE,check=True).stdout)['streams']
    v,a=streams
    assert (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==(3840,2160,'30/1',frames)
    assert a['channels']==2 and abs(float(a['duration'])-frames/30)<.025
    print(dest,frames,'frames',dest.stat().st_size,'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for item in ['film','short','long','takes','work']:
        parser.add_argument(item,type=Path)
    parser.add_argument('--mix-only',action='store_true')
    args = parser.parse_args()
    args.work.mkdir(parents=True,exist_ok=True)
    if not args.mix_only: picture(args)
    mix(args)
