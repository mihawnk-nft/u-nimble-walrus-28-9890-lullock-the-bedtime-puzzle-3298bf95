// Sound, generated, never a file: a low two-note hum that plays under the whole session
// and a soft chime each time a shard settles. Everything is WebAudio oscillators, so the
// game loads nothing over the network. The audio context is created only after the player's
// first gesture (browsers demand that), and every gain follows the session's quiet level,
// so the sound fades with the light.

/** One soft note per settled shard, in order: a slow descending lullaby line. */
const SETTLE_NOTES = [523.25, 440.0, 392.0, 329.63, 293.66, 261.63];

export function createLullabySound() {
  let context = null;
  let master = null;
  let humGain = null;
  let muted = false;
  let settledNotes = 0;

  /** Start the hum. Safe to call before any gesture: it simply waits until one comes. */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      // The hum: two low sines a fifth apart, through a soft low-pass, barely there.
      humGain = context.createGain();
      humGain.gain.value = 0.5;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      humGain.connect(filter);
      filter.connect(master);
      for (const [frequency, gain] of [[110, 0.5], [164.81, 0.28], [220, 0.12]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = gain;
        voice.connect(voiceGain);
        voiceGain.connect(humGain);
        voice.start();
      }
    } catch {
      context = null;
    }
  }

  /** Follow the session's quiet level: called every frame with a value from 0 to 1. */
  function setQuiet(quiet) {
    if (context === null || master === null) return;
    const level = muted ? 0 : 0.09 * quiet;
    master.gain.setTargetAtTime(level, context.currentTime, 0.8);
  }

  /** One soft chime, the next note of the lullaby line, fading out over three seconds. */
  function chime() {
    if (context === null || master === null || muted) return;
    try {
      const note = SETTLE_NOTES[Math.min(settledNotes, SETTLE_NOTES.length - 1)];
      settledNotes += 1;
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = note;
      const voiceGain = context.createGain();
      const now = context.currentTime;
      voiceGain.gain.setValueAtTime(0, now);
      voiceGain.gain.linearRampToValueAtTime(0.16, now + 0.05);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
      voice.connect(voiceGain);
      voiceGain.connect(master);
      voice.start(now);
      voice.stop(now + 3.1);
    } catch {
      // A chime that cannot play is simply skipped: sound is never load-bearing here.
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { ensure, setQuiet, chime, toggleMute };
}
