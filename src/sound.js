// Independent stereo loops. Only the wind changes playback speed.
// AudioParam smoothing keeps the audio clock independent of RAF.
export function createSound() {
  let context, master, started = false, enabled = true;
  let capture, wings, caughtAt = -Infinity, goalAt = -Infinity;
  const tracks = {};

  async function load(name, ready) {
    try {
      const response = await fetch('./assets/audio/' + name + '.mp3');
      if (!response.ok) throw new Error(response.statusText);
      ready(await context.decodeAudioData(await response.arrayBuffer()));
    } catch (error) {
      console.warn('Could not start ' + name, error);
    }
  }

  function loop(name, cutoff) {
    const source = context.createBufferSource();
    const volume = context.createGain();
    const air = context.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = cutoff;
    air.Q.value = -3;
    volume.gain.value = 0;
    source.connect(air).connect(volume).connect(master);
    tracks[name] = { source, rate: source.playbackRate, level: volume.gain, cutoff: air.frequency };
    load(name, buffer => {
      source.buffer = buffer;
      source.loop = true;
      if (started) source.start();
    });
  }

  function play(buffer, level, rate = 1) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    source.connect(gain).connect(master);
    source.start();
  }

  // Construct the audio device during scene setup. On some systems opening
  // it synchronously on the first flight input stalls several display frames.
  // Nothing plays until a gesture, even in browsers that allow autoplay.
  function prepare() {
    if (!enabled) return;
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { enabled = false; return; }
      try {
        context = new Audio();
      } catch {
        // Some browsers require construction inside the gesture itself.
        return;
      }
      master = context.createGain();
      master.connect(context.destination);
      loop('wind', 2000);
      loop('score', 17000);
      loop('hall', 680);
      loop('crowd', 850);
      load('capture', buffer => { capture = buffer; });
      load('wings', buffer => { wings = buffer; });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) context.suspend();
        else if (enabled && started) context.resume();
      });
    }
  }

  function start() {
    if (!enabled) return;
    prepare();
    if (!context) { enabled = false; return; }
    if (context.state !== 'running') context.resume();
    if (!started) {
      started = true;
      for (const {source} of Object.values(tracks)) {
        if (source.buffer) source.start();
      }
    }
  }

  function toggle() {
    enabled = !enabled;
    start();
    if (context) master.gain.setTargetAtTime(+enabled, context.currentTime, .025);
    return enabled;
  }

  function update(dt, {
    speed = 0, hall = 0, pitch = 0, walk = false, catchSnitch = false, goal = false,
    heavy = false, beat = false, wingGain = 1
  }) {
    if (!started || !context || !enabled || !dt) return;
    const v = walk ? 0 : Math.min(1, Math.abs(speed) / 125);
    const time = context.currentTime;
    if (goal) goalAt = time;
    if (catchSnitch && capture && time - caughtAt >= 1) {
      // The chime and the crowd's response share a single sample-accurate cue.
      caughtAt = time;
      play(capture, .72);
    }
    const duck = Math.min(1, Math.max(0, (4 - (time - caughtAt)) / 2.5));
    if (heavy && beat && wings && wingGain > 0) {
      // The main pressure peak lands about 180 ms into the downstroke.
      const rate = 1.06 - .11 * wingGain + .045 * Math.sin(time * 4.1);
      play(wings, .59 * wingGain * (1 - .52 * duck), rate);
    }
    const { wind, score, hall: feast, crowd } = tracks;
    wind.rate.setTargetAtTime(.68 + v * .76, time, .22);
    wind.level.setTargetAtTime((.085 + .91 * v) * (1 - .76 * hall) * (1 - .62 * duck), time, .13);
    wind.cutoff.setTargetAtTime(950 + v * v * 10200, time, .15);
    score.level.setTargetAtTime(.55 - .22 * Math.max(hall, pitch), time, .5);
    score.cutoff.setTargetAtTime(17000 - 12700 * hall, time, .55);
    // Stone walls carry a muffled murmur. Voices and tableware brighten as
    // the doorway opens up, with a short reverberant tail on the way out.
    feast.level.setTargetAtTime(.54 * hall, time, hall > .5 ? .2 : .38);
    feast.cutoff.setTargetAtTime(680 + hall * hall * 11600, time, .16);
    crowd.level.setTargetAtTime((.48 - .28 * duck + .45 * Math.exp((goalAt-time)*1.65)) * pitch, time, duck ? .09 : .3);
    crowd.cutoff.setTargetAtTime(850 + pitch * pitch * 9100, time, .33);
  }

  return { prepare, start, toggle, update, get enabled() { return enabled; } };
}
