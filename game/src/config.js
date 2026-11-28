// Tuning constants, entity dimensions, upper-route platform specs, close-call
// scoring, stage ranges, and painterly autumn/barn/kitchen palettes.
// Invariants preserved from R3: 1280x720 field, groundY 470, turkey jump/speed
// physics, turkey 62px hitbox, and oven 160x110 hitbox.
export const FIELD = { width: 1280, height: 720, groundY: 470 };
export const STEP = 1 / 60;
export const GOAL_METERS = 1000;
export const PX_PER_METER = 26;
export const LIVES = 3;

export const SPEED = {
  base: 395,
  perLevel: 44,
  max: 660,
  title: 220,
};

export const TURKEY = {
  x: 380,
  width: 92,
  height: 96,
  slideHeight: 52,
  jumpVel: -880,
  gravity: 2150,
  fastFall: 1650,
  coyote: 0.09,
  jumpBuf: 0.11,
  minSlide: 0.34,
  invuln: 1.25,
  shieldInvuln: 0.85,
  stumble: 0.52,
  stumbleMult: 0.64,
  burstMax: 100,
  burstStart: 100,
  burstMin: 10,
  burstDrain: 38,
  burstRegen: 6.5,
  burstMult: 1.42,
  burstOffset: 38,
  stepInterval: 0.24,
  dropDuration: 0.22,
};

export const FARMER = {
  scale: 1.5,
  startGap: 68,
  maxGap: 100,
  warnGap: 34,
  dangerGap: 18,
  pxPerGap: 3.15,
  grabOffset: 30,
  baseCreep: 1.05,
  levelCreep: 0.34,
  burstPush: 20,
  hitDrop: 18,
  stumbleCreep: 7,
  pickupPush: 3.5,
  titleGap: 48,
};

export const SPAWN = {
  minGapPx: 380,
  maxGapPx: 560,
  levelGapDrop: 24,
  floorGapPx: 320,
  pickupChance: 0.68,
  gateQuietMeters: 45,
  kitchenOvenEveryM: 170,
  upperRouteChanceBarn: 0.42,
  upperRouteChanceKitchen: 0.52,
};

export const SCORE = {
  corn: 100,
  feather: 25,
  wishbone: 50,
  wishboneBonus: 150,
  goldenFeather: 500,
  closeCall: 250,
  dodge: 10,
  escapeBonus: 1000,
  lifeBonus: 300,
  feastModeBonus: 500,
  timePar: 68,
  timeRate: 30,
};

export const CLOSE_CALL = {
  marginPx: 54,
  popupDuration: 1.55,
  bonus: SCORE.closeCall,
};

export const GOLDEN_FEATHER_TOTAL = 3;
export const GOLDEN_FEATHER_MILESTONES = [465, 720, 845];
export const SHIELD_CRACK_DURATION = 2.6;
export const FEATHER_REFILL = 36;
export const POOL_SIZE = 64;
export const PARTICLE_POOL = 120;
export const POPUP_POOL = 12;

export const HOUSE_RECORD = {
  dist: GOAL_METERS,
  score: 14820,
  rank: 'S',
  stages: 3,
  feathers: GOLDEN_FEATHER_TOTAL,
};

// Entity kinds:
//   0..5  = lethal hazards (with HAY soft-bounce on top)
//   6..9  = pickups (corn, burst feather, wishbone shield, golden feather)
//  10..11 = one-way solid upper-route platforms (butcher table, hanging rack)
export const KIND = {
  FENCE_LOW: 0,
  FENCE_HIGH: 1,
  HAY: 2,
  OVEN: 3,
  KNIFE_GROUND: 4,
  KNIFE_THROWN: 5,
  CORN: 6,
  FEATHER: 7,
  WISHBONE: 8,
  GOLDEN_FEATHER: 9,
  TABLE_PLATFORM: 10,
  RACK_PLATFORM: 11,
};

// Hitboxes for FENCE_LOW..WISHBONE and OVEN (160x110) are strictly preserved.
export const OBS_SPEC = {
  [KIND.FENCE_LOW]: { w: 72, h: 78, yOff: 0, padX: 8, padY: 6 },
  [KIND.FENCE_HIGH]: { w: 96, h: 120, yOff: 44, padX: 8, padY: 6 },
  [KIND.HAY]: { w: 96, h: 80, yOff: 0, padX: 12, padY: 8 },
  [KIND.OVEN]: { w: 160, h: 110, yOff: 0, padX: 16, padY: 8 },
  [KIND.KNIFE_GROUND]: { w: 48, h: 72, yOff: 0, padX: 6, padY: 6 },
  [KIND.KNIFE_THROWN]: { w: 90, h: 36, yOff: 44, padX: 6, padY: 4, extraSpeed: 210 },
  [KIND.CORN]: { w: 36, h: 42, padX: -4, padY: -4 },
  [KIND.FEATHER]: { w: 38, h: 36, padX: -4, padY: -4 },
  [KIND.WISHBONE]: { w: 40, h: 40, padX: -4, padY: -4 },
  [KIND.GOLDEN_FEATHER]: { w: 50, h: 50, padX: -6, padY: 0 },
  // Solid one-way climbable platforms: top surfaces sit at y=342 (table) and y=260 (rack).
  [KIND.TABLE_PLATFORM]: { w: 220, h: 24, yOff: 104, padX: 0, padY: 0, oneWay: true },
  [KIND.RACK_PLATFORM]: { w: 250, h: 20, yOff: 190, padX: 0, padY: 0, oneWay: true },
};

export const STAGE_RANGES = {
  farmyard: { from: 0, to: 400 },
  barn: { from: 400, to: 700 },
  kitchen: { from: 700, to: 1000 },
};

export const HIDE = { radius: 130, duration: 2.6, farmerSearchTime: 2.2 };
export const CALLOUT = { size: 62, duration: 1.4 };
export const EFFECTS = { shakeHit: 0.34, shakeCaught: 0.36 };

export const SKY_STOPS = {
  day: { top: [52, 102, 158], mid: [224, 148, 82], low: [252, 208, 128], sun: [255, 232, 152] },
  sunset: { top: [46, 38, 88], mid: [188, 76, 62], low: [244, 148, 74], sun: [255, 168, 82] },
  dusk: { top: [22, 18, 48], mid: [96, 36, 78], low: [204, 88, 62], sun: [246, 106, 68] },
};

export const PALETTE = {
  backdrop: '#140f1a',
  hillFar: '#3a2c47',
  hillMid: '#52343b',
  hillNear: '#47332b',
  barnRed: '#9a2c24',
  barnDark: '#681a16',
  barnRoof: '#332227',
  barnTrim: '#f3e5cc',
  barnPlank: '#6f3e20',
  barnPlankDark: '#4a2612',
  barnSunbeam: 'rgba(255, 214, 118, 0.22)',
  wood: '#8b5732',
  woodDark: '#522e17',
  woodLight: '#bd814c',
  grassTop: '#677c32',
  grassEdge: '#485a20',
  dirt: '#5c3a23',
  dirtDark: '#3f2515',
  hay: '#dfa438',
  hayLight: '#f8d26b',
  hayShade: '#9e6817',
  ovenIron: '#25232c',
  ovenBrick: '#9a3d27',
  ovenBrickDark: '#682418',
  ovenMortar: '#d9bc97',
  ovenGlow: '#ff6e20',
  flameOuter: '#d92814',
  flameMid: '#ff8a1c',
  flameCore: '#fff69c',
  flameGold: '#ffdb4d',
  steel: '#e2eaf4',
  steelShade: '#8898ab',
  corn: '#f6c83c',
  husk: '#58973a',
  wishbone: '#ffe168',
  goldLight: '#fff8bd',
  goldMid: '#f6be34',
  goldDeep: '#ad6b12',
  turkeyBody: '#7b4120',
  turkeyBodyLight: '#a96234',
  turkeyWing: '#552913',
  turkeyTail: ['#b93422', '#df6b26', '#f0b23a', '#fae2b4'],
  turkeyHead: '#7691ae',
  wattle: '#df3030',
  beak: '#f2b838',
  farmerSkin: '#e6ae84',
  farmerSkinShade: '#bd7c56',
  farmerHat: '#dab059',
  farmerBand: '#b92d27',
  farmerShirt: '#c1382c',
  farmerShirtDark: '#86201a',
  farmerOveralls: '#2c4c7d',
  farmerOverallsDark: '#1c3257',
  heart: '#eb3648',
  heartEmpty: '#3d2c3a',
  panel: 'rgba(22, 15, 29, 0.88)',
  panelBorder: '#e6a84f',
  text: '#fbf4e7',
  muted: '#d2c1aa',
  accent: '#f8c84a',
  danger: '#ff4444',
  safe: '#58c96b',
  kitchenWall: '#7c391e',
  kitchenTile: '#eadbb4',
  kitchenTileDark: '#c6ad7e',
  kitchenGlow: '#ff7a1a',
  tableWood: '#8c5328',
  tableTop: '#ce9250',
  rimWarm: 'rgba(255, 224, 146, 0.72)',
  rimFire: 'rgba(255, 166, 68, 0.85)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_DIST_KEY = 'turkey-run.bestDist';
export const BEST_SCORE_KEY = 'turkey-run.bestScore';
export const BEST_RANK_KEY = 'turkey-run.bestRank';
export const FEAST_MODE_KEY = 'turkey-run.feastMode';
