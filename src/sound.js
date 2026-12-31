// Short, unpitched transients. Mix a body knock with a separately driven
// scrape so skimming a wall doesn't sound like hitting it squarely.
function contactSounds(context) {
  const rate = 24000;
  const sounds = {};
  for (const name of ['stone', 'wood', 'earth', 'water', 'scrape']) {
    const buffer = context.createBuffer(1, rate * .45, rate);
    const data = buffer.getChannelData(0);
    const wood = name === 'wood', soft = name === 'earth';
    let low = 0, mid = 0, grain = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, noise = Math.random() * 2 - 1;
      mid += .34 * (noise - mid);
      low += .036 * (mid - low);
      if (i % 97 === 0) grain = Math.random();
      if (name === 'water') {
        data[i] = (1.7 * low + (mid - low) * grain * .72) * Math.exp(-9 * t);
      } else if (name === 'scrape') {
        data[i] = (mid - low) * (.13 + .7 * grain) * Math.exp(-12 * t);
      } else {
        const thud = Math.sin(t * (wood ? 731 : 439) + 4 * (1 - Math.exp(-58 * t)));
        const snap = wood ? Math.sin(1280 * t) + mid : noise;
        data[i] = (.55 * thud + .68 * low) * Math.exp(-(soft ? 31 : 21) * t)
          + (soft ? .12 : .42) * snap * Math.exp(-85 * t);
      }
    }
    sounds[name] = buffer;
  }
  return sounds;
}

// Independent stereo loops. Only the wind changes playback speed.
// AudioParam smoothing keeps the audio clock independent of RAF.
export function createSound() {
  let context, master, started = false, enabled = true, opened = false;
  let notify = () => {};
  try { enabled = localStorage.getItem('flight.muted') !== 'yes'; } catch {}
  const active = () => enabled && started && context?.state === 'running';
  let capture, wings, caughtAt = -Infinity, goalAt = -Infinity;
  const tracks = {};
  let knocks, lastImpact;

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
  // Defer playback until scene warm-up finishes. Some browsers start the
  // context on their own, others require a trusted tap or key press.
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
      knocks = contactSounds(context);
      loop('wind', 2000);
      loop('score', 17000);
      loop('hall', 680);
      loop('crowd', 850);
      load('capture', buffer => { capture = buffer; });
      load('wings', buffer => { wings = buffer; });
      context.onstatechange = playIfReady;
      document.addEventListener('visibilitychange', visibility);
    }
  }

  function playIfReady() {
    if (opened && !document.hidden && enabled && context?.state === 'running' && !started) {
      started = true;
      for (const {source} of Object.values(tracks)) {
        if (source.buffer) source.start();
      }
    }
    notify(active());
  }

  function visibility() {
    if (document.hidden) context.suspend().catch(() => {});
    else if (started && enabled) start();
    else playIfReady();
  }

  function open() {
    opened = true;
    playIfReady();
  }

  function start() {
    if (!enabled || active() || document.hidden) return;
    prepare();
    if (!context) return;
    if (context.state === 'running') playIfReady();
    else context.resume().then(playIfReady, playIfReady);
  }

  function toggle() {
    // The first tap on a locked speaker unlocks audio instead of muting it.
    enabled = !active();
    try { localStorage.setItem('flight.muted', enabled ? 'no' : 'yes'); } catch {}
    if (enabled) start();
    if (context) master.gain.setTargetAtTime(+enabled, context.currentTime, .025);
    notify(active());
    return enabled;
  }

  function update(dt, {
    speed = 0, hall = 0, pitch = 0, walk = false, catchSnitch = false, goal = false,
    heavy = false, beat = false, wingGain = 1, impact
  }) {
    const strike = impact && impact !== lastImpact && impact.age <= dt;
    lastImpact = impact;
    if (!started || !context || !enabled || !dt) return;
    if (strike && active()) {
      const { surface, strength, slip } = impact;
      const rate = (heavy ? .88 : 1.1) - strength * .21;
      play(knocks[surface], .73 * Math.sqrt(strength), rate);
      if (slip > 5 && surface !== 'water') play(knocks.scrape, .43 * Math.min(1, slip / 58), rate);
    }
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

  function onChange(fn) { notify = fn; notify(active()); }
  // Safari may grant activation only on touchend, after the flight controls
  // have already reacted to pointerdown. Avoid toggling the speaker twice.
  document.addEventListener('touchend', e => {
    if (opened && !e.target.closest?.('#sound')) start();
  }, {passive:true});
  return { prepare, open, start, toggle, update, onChange,
    get locked() { return enabled && !active(); } };
}
