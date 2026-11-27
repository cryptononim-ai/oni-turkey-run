// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// The turkey runs right across a farm at golden hour; the farmer chases from the left.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres to the forest: reach it and the turkey escapes. */
export const GOAL_DISTANCE = 1500;

/** Pixels of scroll that make one metre of distance. */
export const PX_PER_METRE = 20;

export const PLAYER = {
  x: 240,
  width: 64,
  height: 66,
  slideHeight: 34,
  /** Upward speed when a jump starts, px/s. */
  jumpSpeed: 1060,
  /** Downward pull while airborne, px/s^2. */
  gravity: 2500,
  /** How long one slide lasts, in seconds. */
  slideTime: 0.55,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** World scroll speed, px/s, and how much each level adds. */
export const SPEED = { base: 380, perLevel: 42, maxLevel: 8 };

/** A level lasts this many metres; speed and spawn rate grow with it. */
export const LEVEL_METRES = 250;

/** Ground obstacles the turkey jumps over. */
export const OBSTACLE = {
  hay: { width: 74, height: 56 },
  fence: { width: 52, height: 72 },
  oven: { width: 84, height: 108 },
};

/** A carving knife the farmer throws: it flies at body height, so the turkey slides under it. */
export const KNIFE = {
  width: 76,
  height: 26,
  /** Extra speed over the world scroll, px/s. */
  extraSpeed: 260,
  dodgePoints: 5,
};

export const CORN = {
  size: 30,
  points: 25,
  goldenPoints: 100,
};

/** Spawn pacing: seconds between spawns, shrinking with level, never below the floor. */
export const SPAWN = {
  interval: 1.15,
  intervalScale: 0.92,
  minInterval: 0.55,
  /** Minimum gap in pixels between a new spawn and the last spawned thing. */
  minGap: 340,
};

/** How many things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** The farmer's chase: pixels behind the turkey. A hit closes the gap; clean running opens it. */
export const FARMER = {
  gapStart: 210,
  gapMin: 46,
  gapMax: 260,
  /** Pixels the farmer gains on every stumble. */
  lunge: 62,
  /** Pixels he falls back per metre run clean. */
  recoverPerMetre: 0.35,
};

export const PALETTE = {
  backdrop: '#2b1d16',
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e85d75',
  sun: '#ffd166',
  sunGlow: '#ffe29a',
  cloud: '#fff3e0',
  hillFar: '#8e6b8a',
  hillNear: '#6b4f5e',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  tree: '#3e6b34',
  treeDark: '#2c4f26',
  ground: '#7a5230',
  grass: '#5c8a3c',
  grassDark: '#4a7030',
  fence: '#6b4423',
  hay: '#e8b84b',
  hayDark: '#c98f2e',
  ovenBrick: '#9c4a32',
  ovenDark: '#6e3222',
  ovenDoor: '#241a14',
  fire: '#ff9f1c',
  fireCore: '#ffd166',
  knife: '#d7dce3',
  knifeEdge: '#f4f6f9',
  handle: '#7a4a26',
  corn: '#f2c94c',
  cornDark: '#d9a521',
  husk: '#5c8a3c',
  gold: '#ffd700',
  feather: '#f5f0e6',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#f2ede4',
  beak: '#f4842c',
  wattle: '#e5534b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#3b6ea5',
  farmerHat: '#e8c96a',
  farmerSkin: '#e8b88a',
  panel: '#2b1d16',
  panelEdge: '#f7b267',
  text: '#fff8ec',
  muted: '#e8c9a0',
  danger: '#ff5d5d',
  heart: '#ff5d5d',
  heartEmpty: '#5c4030',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
