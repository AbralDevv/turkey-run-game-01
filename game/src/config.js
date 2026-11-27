// Tuning constants, entity dimensions, and dynamic afternoon-to-dusk palette.
// Playfield is 1280x720 logical pixels; renderer scales to fit any viewport.

export const FIELD = { width: 1280, height: 720, groundY: 590 };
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
  width: 58,
  height: 60,
  slideHeight: 32,
  jumpVel: -775,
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
};

export const FARMER = {
  startGap: 68,
  maxGap: 100,
  warnGap: 34,
  dangerGap: 18,
  pxPerGap: 3.15,
  grabOffset: 30,
  baseCreep: 1.05,
  levelCreep: 0.34,
  burstPush: 16,
  hitDrop: 25,
  stumbleCreep: 11,
  pickupPush: 3.5,
  titleGap: 48,
};

export const SPAWN = {
  minGapPx: 330,
  maxGapPx: 560,
  levelGapDrop: 28,
  floorGapPx: 255,
  pickupChance: 0.68,
  gateQuietMeters: 45,
};

export const SCORE = {
  corn: 100,
  feather: 25,
  wishbone: 50,
  wishboneBonus: 150,
  dodge: 10,
  escapeBonus: 1000,
  lifeBonus: 300,
  timePar: 68,
  timeRate: 30,
};

export const FEATHER_REFILL = 36;
export const POOL_SIZE = 48;
export const PARTICLE_POOL = 96;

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
};

export const OBS_SPEC = {
  [KIND.FENCE_LOW]: { w: 50, h: 52, yOff: 0, padX: 8, padY: 6 },
  [KIND.FENCE_HIGH]: { w: 68, h: 80, yOff: 44, padX: 8, padY: 4 },
  [KIND.HAY]: { w: 68, h: 56, yOff: 0, padX: 10, padY: 8 },
  [KIND.OVEN]: { w: 74, h: 70, yOff: 0, padX: 10, padY: 8 },
  [KIND.KNIFE_GROUND]: { w: 26, h: 54, yOff: 0, padX: 5, padY: 6 },
  [KIND.KNIFE_THROWN]: { w: 54, h: 22, yOff: 44, padX: 6, padY: 4, extraSpeed: 210 },
  [KIND.CORN]: { w: 30, h: 36, padX: -4, padY: -4 },
  [KIND.FEATHER]: { w: 32, h: 30, padX: -4, padY: -4 },
  [KIND.WISHBONE]: { w: 34, h: 34, padX: -4, padY: -4 },
};

export const SKY_STOPS = {
  day: { top: [64, 126, 178], mid: [228, 162, 92], low: [252, 212, 134], sun: [255, 232, 148] },
  sunset: { top: [54, 46, 98], mid: [194, 82, 68], low: [244, 152, 78], sun: [255, 166, 78] },
  dusk: { top: [20, 22, 54], mid: [88, 38, 86], low: [196, 86, 68], sun: [242, 98, 66] },
};

export const PALETTE = {
  backdrop: '#16111c',
  hillFar: '#3d3048',
  hillNear: '#4d3a34',
  barnRed: '#9e2e27',
  barnDark: '#6e1d19',
  barnRoof: '#35262a',
  barnTrim: '#f2e6d0',
  wood: '#8b5732',
  woodDark: '#57331a',
  woodLight: '#b57b4a',
  grassTop: '#6b7e34',
  grassEdge: '#4f5e24',
  dirt: '#5e3c25',
  dirtDark: '#442a19',
  hay: '#dfa73b',
  hayLight: '#f6cb64',
  hayShade: '#a8721d',
  ovenIron: '#2c2c34',
  ovenBrick: '#7d3428',
  ovenGlow: '#ff6e20',
  flameGold: '#ffdb4d',
  steel: '#dce4ee',
  steelShade: '#8c99aa',
  corn: '#f6c83c',
  husk: '#5c9c3d',
  wishbone: '#ffe066',
  turkeyBody: '#7c4322',
  turkeyWing: '#5c2f16',
  turkeyTail: ['#b93524', '#de6a28', '#edb03b', '#f8dfb0'],
  turkeyHead: '#7c96b2',
  wattle: '#df3232',
  beak: '#f2b738',
  farmerSkin: '#e6b18a',
  farmerHat: '#d8ad56',
  farmerBand: '#b82e2a',
  farmerShirt: '#c43e32',
  farmerOveralls: '#2e4e7e',
  heart: '#e83b48',
  heartEmpty: '#463744',
  panel: 'rgba(24, 18, 32, 0.88)',
  panelBorder: '#e2a34f',
  text: '#faf3e6',
  muted: '#cbbba6',
  accent: '#f7c548',
  danger: '#ff4949',
  safe: '#59c96b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_DIST_KEY = 'turkey-run.bestDist';
export const BEST_SCORE_KEY = 'turkey-run.bestScore';
