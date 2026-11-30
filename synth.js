import { trackLength } from './public/catalog.js';

const sampleRate = 24_000;
const tau = 2 * Math.PI;
const frequency = (note) => 440 * 2 ** ((note - 69) / 12);
const wave = (pitch, time) => Math.sin(tau * pitch * time);

export function renderTrack(track) {
  const seconds = trackLength(track);
  const sampleCount = Math.round(seconds * sampleRate);
  const wav = Buffer.alloc(44 + sampleCount * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(sampleCount * 2, 40);

  const beat = 60 / track.bpm;
  const mellow = track.voice === 'soft';
  const electronic = track.voice === 'synth';
  const stepTime = beat * (mellow ? 1 : 0.5);
  const progression = electronic ? [0, -2, 3, 5] : [0, 5, -3, 7];
  const chords = progression.map((shift) => {
    const base = track.root + shift;
    return [frequency(base - 12), frequency(base + (mellow || electronic ? 3 : 4)), frequency(base + 7)];
  });
  const melodies = progression.map((shift) => track.phrase.map((note) => frequency(track.root + note + shift)));
  let noiseSeed = 15;

  for (let sample = 0; sample < sampleCount; sample++) {
    const time = sample / sampleRate;
    const bar = Math.floor(time / (beat * 4));
    const chordIndex = Math.floor(bar / 2) % chords.length;
    const [bass, third, fifth] = chords[chordIndex];
    const step = Math.floor(time / stepTime);
    const note = melodies[chordIndex][step % track.phrase.length];
    const phase = time % stepTime;
    const tick = time % beat;
    const noteEnvelope = Math.min(1, phase / (mellow ? .09 : .012)) * Math.exp(-phase / (stepTime * .42));
    const lead = wave(note, phase) + (electronic ? .36 : .12) * wave(note * 2, phase) + .08 * wave(note * 3, phase);
    const harmony = (wave(third, time) + wave(fifth, time)) * Math.min(1, (time % (beat * 8)) / .2);
    let mix = lead * noteEnvelope * .24 + harmony * (mellow ? .072 : .035);
    mix += wave(bass, time) * (mellow ? .07 : .13 * Math.exp(-tick * 4));

    if (!mellow) {
      const kick = wave(49 + 48 * Math.exp(-tick * 16), tick) * Math.exp(-tick * 21);
      noiseSeed = (Math.imul(1664525, noiseSeed) + 1013904223) >>> 0;
      const noise = (noiseSeed / 0x100000000 * 2 - 1) * Math.exp(-(time % (beat / 2)) * 48);
      mix += kick * (electronic ? .24 : .10) + noise * (electronic ? .075 : .035);
    }

    const fade = Math.min(1, time / .16, (seconds - time) / .7);
    wav.writeInt16LE(Math.round(mix * fade * 32767), 44 + sample * 2);
  }
  return wav;
}
