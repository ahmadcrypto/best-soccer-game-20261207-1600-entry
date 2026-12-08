// Sepak Bola Kampung: every tuning number and colour in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A full match lasts three minutes of play. */
export const MATCH_SECONDS = 180;

/** The pitch rectangle (inside the HUD bar and the crowd strips). */
export const PITCH = { left: 56, top: 96, right: 1224, bottom: 648 };

/** Goal mouths: the opening in the middle of each end line. */
export const GOAL = { halfHeight: 62, depth: 30 };

export const BALL = { radius: 9, friction: 1.35, maxSpeed: 980, shootSpeed: 760 };

export const PLAYER = {
  radius: 17,
  userSpeed: 250,
  mateSpeed: 235,
  foeSpeed: 228,
  keeperSpeed: 265,
  accel: 14,
  stealRange: 24,
  stealCooldown: 0.9,
  dribbleOffset: 20,
};

/** Seconds the "GOOOL!" banner stays up before the next kick-off. */
export const GOAL_BANNER_SECONDS = 2.2;

/** How far ahead of the ball the keeper stands, and how far he may stray sideways. */
export const KEEPER = { standOff: 34, roam: 52 };

export const TEAMS = {
  senja: {
    name: 'KAMPUNG SENJA',
    short: 'SENJA',
    shirt: '#2fa866',
    shorts: '#123f2a',
    skin: '#e8b98a',
    attacksRight: true,
  },
  pagi: {
    name: 'KAMPUNG PAGI',
    short: 'PAGI',
    shirt: '#ef8f2e',
    shorts: '#5b3410',
    skin: '#c98d5f',
    attacksRight: false,
  },
};

export const PALETTE = {
  duskTop: '#2b3a67',
  duskMid: '#7a5a8c',
  duskLow: '#e0784a',
  dirt: '#8a6b46',
  grassA: '#3f9e4d',
  grassB: '#379245',
  line: '#f4f6ee',
  crowdDot: ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff'],
  hud: '#141a2e',
  hudEdge: '#2c3a5e',
  text: '#f5f2e8',
  muted: '#b9c0d4',
  ball: '#f8f9f5',
  banner: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result (goal difference) is kept between visits. */
export const BEST_KEY = 'sepak-bola-kampung.best';
