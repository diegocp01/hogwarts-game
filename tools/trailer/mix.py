"""Mix the game's existing stereo stems against captured wingbeat times."""
import json, os, subprocess, sys
from pathlib import Path

preview = '--preview' in sys.argv
dest = Path('preview' if preview else 'out')
timeline = json.loads((dest/'timeline.json').read_text())
assert timeline['length'] == 54
layers = []
filters = []
def layer(stem, at, start, duration, gain, attack, release, rate=1, cutoff=18000):
    i = len(layers)
    layers.extend(['assets/audio/'+stem+'.mp3'])
    chain = (f'[{i}:a]aresample=48000,atrim=start={start},asetpts=PTS-STARTPTS,'
             f'asetrate={round(rate*48000)},aresample=48000,atrim=duration={duration},'
             f'lowpass=f={cutoff},volume={gain},afade=t=in:d={attack},'
             f'afade=t=out:st={duration-release}:d={release},adelay={round(at*1000)}:all=1[a{i}]')
    filters.append(chain)

layer('score',0,19.25,54,.81,.58,1.25)
layer('wind',0,.2,10.97,.7,.18,.88,1.1,8800)
layer('wind',5.36,8.8,2.4,.47,1.26,.86,1.24)
layer('hall',9.92,.5,6.4,.72,.98,1.35,1,4200)
layer('hall',14.81,11,10.43,.34,.55,.8,.84,1350)
layer('wind',23.85,.6,10.35,.58,1.3,1.23,.96,7600)
for kind, time in timeline['events']:
    if kind=='wing':
        layer('wings',time,0,1.06,1.08,.012,.24,.91)
layer('crowd',32.25,.1,18.67,.69,1.4,.92,1,4400)
layer('wind',35.21,0,12.4,.42,.56,1.5,1.21)
for time in [35.04,38.58,42.32,45.5]:
    layer('wind',time,5,1.04,.49,.48,.49,1.42)
layer('capture',48.39,0,5.61,.82,.025,1.84)
layer('crowd',48.38,10,3.57,.55,.19,2.16,1.01,7600)
layer('wind',50,9.4,4,.17,.48,1.12,.82,3200)
inputs = ''.join(f'[a{i}]' for i in range(len(layers)))
filters.append(inputs+f'amix=inputs={len(layers)}:normalize=0:duration=first,alimiter=limit=0.87:level=false:latency=1,atrim=duration=54[mix]')
cmd = [os.environ.get('FF','ffmpeg'),'-y','-loglevel','error']
for path in layers:
    cmd += ['-i',path]
if not preview:
    cmd += ['-i','film.mp4','-map',f'{len(layers)}:v','-c:v','copy']
cmd += ['-filter_complex',';'.join(filters),'-map','[mix]','-c:a','aac','-b:a','256k','-ar','48000',
        '-metadata','title=Hogwarts · First Flight','-movflags','+faststart']
subprocess.run(cmd+[str(dest/('check.m4a' if preview else 'Hogwarts-First-Flight-4K.mp4'))],check=True)
