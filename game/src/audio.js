export function createAudio() {
  let context;
  let muted = false;
  const notes = {
    shoot: [410, 170, .095, 'triangle', .045],
    charge: [240, 720, .19, 'sawtooth', .047],
    hit: [150, 72, .12, 'square', .045],
    boom: [90, 22, .42, 'sawtooth', .086],
    pickup: [510, 1000, .19, 'sine', .11],
    alarm: [610, 265, .45, 'triangle', .105]
  };
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; },
    unlock() {
      if (!context) context = new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    play(name) {
      if (muted || context?.state !== 'running') return;
      const [from, to, duration, shape, volume] = notes[name];
      const time = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(from, time);
      oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + duration);
    }
  };
}
