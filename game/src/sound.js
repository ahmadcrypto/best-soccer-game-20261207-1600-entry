// Tiny synthesised sounds (WebAudio, no audio files): a kick thump, a goal
// whistle-and-cheer, and the full-time whistle. Everything is guarded so the
// game stays silent where audio is unavailable.

export function createSound() {
  let ctx = null;

  function audio() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = audio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ac.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur);
    } catch {
      // A suspended context is fine: the game plays on silently.
    }
  }

  function kick() {
    tone(140, 0.12, 'sine', 0.25);
    tone(70, 0.1, 'triangle', 0.2);
  }

  function goal() {
    tone(660, 0.16, 'square', 0.12);
    tone(880, 0.16, 'square', 0.12, 0.14);
    tone(1320, 0.3, 'square', 0.1, 0.28);
  }

  function whistle(long) {
    tone(2200, long ? 0.5 : 0.18, 'sine', 0.16);
    tone(2350, long ? 0.5 : 0.18, 'sine', 0.1);
    if (long) tone(2200, 0.4, 'sine', 0.16, 0.55);
  }

  return { kick, goal, whistle };
}
