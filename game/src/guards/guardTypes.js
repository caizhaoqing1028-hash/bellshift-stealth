// The household of Bellwether Hall. Four kinds of guard, each read differently on the floor:
// footmen walk lantern rounds, porters stand and sweep a long gaze, hounds see little but hear
// everything and run you down, and bell-wardens ring the house bell when they raise the alarm,
// which sets the whole house shuffling faster.

const DEG = Math.PI / 180;

export const GUARD_TYPES = {
  footman: {
    label: 'Footman',
    walk: 1.55,
    hurry: 2.1,
    chase: 3.2,
    range: 6.4,
    half: 32 * DEG,
    ears: 1.0,
    eyes: 1.0,
    lantern: true,
    coat: '#d8473b',
    trim: '#f6d27a',
  },
  porter: {
    label: 'Porter',
    walk: 0,
    hurry: 1.8,
    chase: 3.0,
    range: 8.2,
    half: 23 * DEG,
    ears: 0.8,
    eyes: 1.2,
    lantern: false,
    sentry: true,
    coat: '#9b5de5',
    trim: '#e9d5ff',
  },
  hound: {
    label: 'Hound',
    walk: 1.9,
    hurry: 3.5,
    chase: 4.5,
    range: 3.8,
    half: 58 * DEG,
    ears: 1.9,
    eyes: 0.8,
    lantern: false,
    leash: 10,
    coat: '#b9773a',
    trim: '#f3d9b1',
  },
  warden: {
    label: 'Bell-warden',
    walk: 1.45,
    hurry: 2.0,
    chase: 3.15,
    range: 6.0,
    half: 34 * DEG,
    ears: 1.1,
    eyes: 1.0,
    lantern: true,
    ringsBell: true,
    coat: '#169e8c',
    trim: '#b9fff4',
  },
};

export const BARKS = {
  footman: {
    suspicious: ['Hm?', 'Who goes there?', 'Something moved...'],
    investigate: ["I'll take a look.", 'Show yourself.'],
    hear: ['What was that?', 'Hear that?'],
    search: ['Nothing here...', 'Must be the clockwork.'],
    alarm: ['THIEF!', 'Stop right there!'],
    calm: ['Just the house settling.'],
  },
  porter: {
    suspicious: ['Hm?', 'Who is it?'],
    investigate: ['Stay where you are.'],
    hear: ['Eh? A noise?'],
    search: ['Odd...'],
    alarm: ['INTRUDER!'],
    calm: ['Back to my post.'],
  },
  hound: {
    suspicious: ['Grr?', 'Sniff sniff'],
    investigate: ['*sniff*'],
    hear: ['Ears up!'],
    search: ['*snuffle*'],
    alarm: ['WOOF! WOOF!'],
    calm: ['*yawn*'],
  },
  warden: {
    suspicious: ['Hm? Who rang?', 'Something stirs...'],
    investigate: ['Show yourself.'],
    hear: ['A bell? No...'],
    search: ['Nothing. Odd.'],
    alarm: ['RING THE HOUSE BELL!'],
    calm: ['All quiet on the board.'],
  },
};

// Each kind of guard carries its own lines, so whoever reads a guard's type can make him talk.
for (const [kind, type] of Object.entries(GUARD_TYPES)) type.barks = BARKS[kind] ?? {};
