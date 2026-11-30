export const moods = {
  happy: {
    label: 'Happy',
    title: 'A little sunshine',
    description: 'Bright melodies and easy grooves.',
    navigation: 'Browse',
    section: 'Pick a track',
    start: 'Play the first track',
    tracks: [
      { id: 'window-seat', title: 'Window Seat', style: 'Light keys', bpm: 108, root: 60, bars: 12, voice: 'keys', phrase: [0, 4, 7, 9, 7, 4, 2, 4] },
      { id: 'slow-sunday', title: 'Slow Sunday', style: 'Soft shuffle', bpm: 94, root: 65, bars: 12, voice: 'keys', phrase: [0, 2, 4, 7, 4, 2, 9, 7] },
      { id: 'open-windows', title: 'Open Windows', style: 'Bouncy piano', bpm: 116, root: 62, bars: 12, voice: 'keys', phrase: [0, 7, 4, 2, 4, 9, 7, 4] },
    ],
  },
  depressed: {
    label: 'Depressed',
    title: 'A quiet corner',
    description: 'Gentle instrumentals you can take at your own pace.',
    navigation: 'Start here',
    section: 'Start with one track',
    start: 'Play this track',
    tracks: [
      { id: 'after-the-rain', title: 'After the Rain', style: 'Soft ambient', bpm: 70, root: 57, bars: 8, voice: 'soft', phrase: [0, 3, 7, 10, 7, 3, 2, 0] },
      { id: 'low-light', title: 'Low Light', style: 'Slow piano', bpm: 64, root: 60, bars: 8, voice: 'soft', phrase: [0, 7, 3, 2, 0, 5, 3, 7] },
      { id: 'blue-hour', title: 'Blue Hour', style: 'Warm pads', bpm: 76, root: 55, bars: 8, voice: 'soft', phrase: [0, 2, 3, 7, 5, 3, 2, 0] },
    ],
  },
  excited: {
    label: 'Excited',
    title: 'Turn it up',
    description: 'Fast beats and sharp synths. Start anywhere in the queue.',
    navigation: 'Queue',
    section: 'Quick-play queue',
    start: 'Play the queue',
    tracks: [
      { id: 'green-light', title: 'Green Light', style: 'Synth pulse', bpm: 132, root: 57, bars: 16, voice: 'synth', phrase: [0, 0, 3, 7, 0, 10, 7, 3] },
      { id: 'night-shift', title: 'Night Shift', style: 'Club instrumental', bpm: 144, root: 60, bars: 16, voice: 'synth', phrase: [0, 7, 0, 3, 10, 7, 5, 3] },
      { id: 'fast-lane', title: 'Fast Lane', style: 'Electro beat', bpm: 152, root: 55, bars: 16, voice: 'synth', phrase: [0, 3, 7, 3, 0, 7, 10, 7] },
    ],
  },
};

export const surveyQuestions = [
  { id: 'mood_fit', text: 'How well did the site fit your mood?', low: 'Didn’t fit', high: 'Fit very well' },
  { id: 'navigation_ease', text: 'How easy was it to find and play music?', low: 'Very difficult', high: 'Very easy' },
  { id: 'feeling_after', text: 'How do you feel now compared with before the session?', low: 'Much worse', high: 'Much better' },
];

export function trackLength(track) {
  return track.bars * 4 * 60 / track.bpm;
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds || 0);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
