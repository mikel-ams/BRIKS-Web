// Original 32-step arrangements: lead, bass, harmony, and percussion.
export const SONGS = {
  pulse: {
    name: 'Pixel Pulse',
    step: 0.145,
    root: 60,
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 11, 14],
    ],
    lead: [
      12,
      null,
      15,
      19,
      17,
      null,
      15,
      10,
      20,
      null,
      19,
      15,
      12,
      15,
      null,
      10,
      17,
      15,
      12,
      null,
      8,
      12,
      15,
      17,
      19,
      null,
      14,
      17,
      15,
      14,
      11,
      null,
    ],
    wave: 'square',
  },
  horizon: {
    name: 'Night Horizon',
    step: 0.192,
    root: 57,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [8, 12, 15],
      [3, 7, 10],
    ],
    lead: [
      7,
      null,
      12,
      null,
      15,
      14,
      12,
      null,
      12,
      null,
      17,
      15,
      12,
      null,
      8,
      null,
      15,
      19,
      null,
      20,
      19,
      15,
      12,
      null,
      10,
      null,
      14,
      15,
      14,
      null,
      7,
      null,
    ],
    wave: 'triangle',
  },
  orbit: {
    name: 'Orbital Drift',
    step: 0.164,
    root: 62,
    chords: [
      [0, 4, 7],
      [7, 11, 14],
      [9, 12, 16],
      [5, 9, 12],
    ],
    lead: [
      12,
      16,
      null,
      19,
      21,
      19,
      null,
      16,
      14,
      null,
      19,
      23,
      21,
      null,
      19,
      14,
      16,
      21,
      24,
      null,
      23,
      21,
      16,
      null,
      17,
      21,
      null,
      19,
      17,
      14,
      12,
      null,
    ],
    wave: 'triangle',
  },
};
export const SONG_IDS = Object.keys(SONGS);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export function arrange(song, index, transpose = 0, boss = 0) {
  const i = index % 32,
    bar = Math.floor(i / 8),
    chord = song.chords[bar],
    beat = i % 8,
    root = song.root + transpose,
    step = song.step;
  let notes = [];
  const note = (n, d, w, g, pan = 0) =>
    notes.push({ f: hz(root + n), d: step * d, w, g, pan });
  const section = Math.floor(index / 32) % 4;
  const melody =
    section === 2 && i % 8 === 7
      ? chord[2] + 12
      : section === 3 && i % 4 === 3
        ? chord[1] + 12
        : song.lead[i];
  if (melody !== null)
    note(
      melody,
      i % 4 === 0 ? 1.6 : 0.82,
      boss ? 'square' : song.wave,
      0.052,
      i % 2 ? 0.18 : -0.18,
    );
  if (beat % 2 === 0)
    note(
      chord[beat === 4 ? 2 : 0] - 24,
      beat === 0 ? 1.8 : 1.3,
      'triangle',
      0.085,
      0,
    );
  if (beat === 2 || beat === 6 || (section === 1 && beat === 7))
    note(
      chord[beat === 2 ? 1 : 2] + 12,
      0.8,
      'sine',
      0.026,
      beat === 2 ? -0.38 : 0.38,
    );
  if (section === 3 && beat === 4)
    note(chord[0] + 12, 1.5, 'triangle', 0.023, 0.3);
  if (beat === 0 || beat === 4) note(-31, 0.48, 'sine', 0.065);
  else if (beat === 2 || beat === 6) note(29, 0.23, 'triangle', 0.018, 0.22);
  return notes;
}
